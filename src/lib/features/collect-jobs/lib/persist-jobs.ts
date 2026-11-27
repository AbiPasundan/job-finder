import {
	jobRepository,
	jobSourceRecordRepository,
	type Job,
	type JobSourceRecord
} from '#entities/job';
import { runInTransaction } from '#shared/lib/database';
import type { NormalizedJobInput } from '../model/collection.types';
import { createDeduplicationKey, hashContent, hasLocation } from './deduplicate';
import { canonicalizeUrl } from './normalize';

export interface PersistStatistics {
	created: number;
	/** Known listings whose content changed. */
	updated: number;
	/** Listings already stored, from this source unchanged or from another source. */
	duplicates: number;
}

/** Fields a source owns. `status` and everything else user-managed is never in this list. */
function collectedFields(input: NormalizedJobInput) {
	const { externalId: _e, sourceUrl: _s, rawData: _r, ...fields } = input;
	return {
		...fields,
		canonicalUrl: canonicalizeUrl(input.applicationUrl),
		deduplicationKey: createDeduplicationKey(input)
	};
}

async function findMergeTarget(
	sourceId: string,
	fields: ReturnType<typeof collectedFields>
): Promise<Job | undefined> {
	if (fields.canonicalUrl) {
		const [byUrl] = await jobRepository.findByCanonicalUrl(fields.canonicalUrl);
		if (byUrl) return byUrl;
	}
	// Same company, title and location from a *different* source is the same opening. Within
	// one source such listings are separate postings, and a key without location is too vague.
	if (!hasLocation(fields.deduplicationKey)) return undefined;
	const candidates = await jobRepository.findByDeduplicationKey(fields.deduplicationKey);
	return candidates.find((job) => !job.sourceIds.includes(sourceId));
}

async function persistOne(
	sourceId: string,
	input: NormalizedJobInput,
	now: string,
	statistics: PersistStatistics
): Promise<void> {
	const fields = collectedFields(input);
	const contentHash = hashContent(fields);
	const recordFields = {
		externalId: input.externalId,
		originalUrl: input.sourceUrl,
		rawData: input.rawData,
		lastSeenAt: now,
		contentHash
	};

	const record: JobSourceRecord | undefined = input.externalId
		? await jobSourceRecordRepository.findBySourceAndExternalId(sourceId, input.externalId)
		: await jobSourceRecordRepository.findBySourceAndUrl(sourceId, input.sourceUrl);
	const known = record && (await jobRepository.getById(record.jobId));

	if (record && known) {
		const changed = record.contentHash !== contentHash;
		await jobSourceRecordRepository.update(record.id, recordFields);
		await jobRepository.update(known.id, {
			...(changed ? fields : {}),
			isActive: true,
			lastCollectedAt: now
		});
		statistics[changed ? 'updated' : 'duplicates'] += 1;
		return;
	}

	const target = await findMergeTarget(sourceId, fields);
	const job =
		target ??
		(await jobRepository.create({
			...fields,
			status: 'NEW',
			isActive: true,
			firstCollectedAt: now,
			lastCollectedAt: now,
			sourceIds: [sourceId],
			sourceRecordIds: []
		}));

	let recordId: string;
	if (record) {
		// The record outlived its job (e.g. the job was deleted): attach it to the new one.
		await jobSourceRecordRepository.update(record.id, { ...recordFields, jobId: job.id });
		recordId = record.id;
	} else {
		recordId = (
			await jobSourceRecordRepository.create({
				...recordFields,
				jobId: job.id,
				sourceId,
				collectedAt: now
			})
		).id;
	}

	// A merge only links the source; the other source's data is kept as it is.
	await jobRepository.update(job.id, {
		sourceIds: [...new Set([...job.sourceIds, sourceId])],
		sourceRecordIds: [...new Set([...job.sourceRecordIds, recordId])],
		isActive: true,
		lastCollectedAt: now
	});
	statistics[target ? 'duplicates' : 'created'] += 1;
}

/**
 * Stores the collected listings of one source in a single transaction: either all of them are
 * written or none (COLLECTION_STRATEGY.md §10).
 */
export function persistJobs(
	sourceId: string,
	jobs: NormalizedJobInput[],
	now: string
): Promise<PersistStatistics> {
	return runInTransaction('rw', ['jobs', 'jobSourceRecords'], async () => {
		const statistics: PersistStatistics = { created: 0, updated: 0, duplicates: 0 };
		for (const input of jobs) await persistOne(sourceId, input, now, statistics);
		return statistics;
	});
}
