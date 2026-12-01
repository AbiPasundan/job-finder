import {
	collectionErrorRepository,
	collectionRunRepository,
	type CollectionRun
} from '#entities/collection-run';
import { jobSourceRepository, SOURCE_CATALOG, type JobSource } from '#entities/job-source';
import { DATA_LOCK_NAME } from '#shared/lib/database';
import { getCurrentTimestamp } from '#shared/lib/date';
import { AppError, getUserMessage } from '#shared/lib/errors';
import type { CollectionResult } from '../model/collection.types';
import { filterJobs } from './filter-jobs';
import { persistJobs, type PersistStatistics } from './persist-jobs';
import { runAdapter, sourceRegistry, type SourceRegistry } from './source-registry';

export type SourceProgress =
	'COLLECTING' | 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'CANCELLED' | 'SKIPPED';

export interface CollectOptions {
	signal?: AbortSignal;
	/** Limit the run to these source entity IDs, e.g. to retry one failed source. */
	sourceIds?: string[];
	onprogress?: (source: JobSource, progress: SourceProgress) => void;
	registry?: SourceRegistry;
	/** Sources collected at the same time. */
	concurrency?: number;
}

interface SourceOutcome {
	source: JobSource;
	result: CollectionResult;
	persisted: PersistStatistics;
}

let running = false;

export const isCollectionRunning = () => running;

/** Enabled sources with a permitted integration; company boards also need a company (D27). */
export const isCollectable = (source: JobSource) =>
	source.isEnabled &&
	SOURCE_CATALOG[source.slug].isSupported &&
	(!SOURCE_CATALOG[source.slug].companyBoard || Boolean(source.configuration.companies?.length));

/** False while a source's minimum interval since its last attempt has not passed (D19). */
export const isSourceDue = (source: JobSource, now = Date.now()) =>
	!source.nextCollectionAt || Date.parse(source.nextCollectionAt) <= now;

const formatTime = (value: string) =>
	new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Runs `task` for every item with at most `limit` in flight. */
async function eachLimited<T>(items: T[], limit: number, task: (item: T) => Promise<void>) {
	const queue = [...items];
	const workers = Array.from({ length: Math.min(limit, queue.length) }, async () => {
		for (let item = queue.shift(); item !== undefined; item = queue.shift()) await task(item);
	});
	await Promise.all(workers);
}

async function collectSource(
	source: JobSource,
	{ signal, registry = sourceRegistry }: CollectOptions,
	runId: string
): Promise<SourceOutcome> {
	const empty: PersistStatistics = { created: 0, updated: 0, duplicates: 0 };
	const adapter = registry.get(source.slug);
	let result: CollectionResult = adapter
		? await runAdapter(adapter, { ...source.configuration, signal })
		: {
				sourceId: source.slug,
				status: 'FAILED',
				jobs: [],
				statistics: { jobsFound: 0, jobsAccepted: 0, duplicatesDetected: 0 },
				errors: [
					{ code: 'SOURCE_UNAVAILABLE', message: 'No adapter is registered.', recoverable: false }
				]
			};

	let persisted = empty;
	if (result.jobs.length > 0 && !signal?.aborted) {
		try {
			persisted = await persistJobs(
				source.id,
				filterJobs(result.jobs, source.configuration),
				getCurrentTimestamp()
			);
		} catch (error) {
			console.error(`[collect-jobs] Saving jobs from "${source.slug}" failed`, error);
			result = {
				...result,
				status: 'FAILED',
				errors: [
					...result.errors,
					{ code: 'UNKNOWN_ERROR', message: getUserMessage(error), recoverable: true }
				]
			};
		}
	}

	// A cancelled source did not fail: nothing about it is recorded.
	if (signal?.aborted) return { source, result, persisted };

	const now = getCurrentTimestamp();
	for (const error of result.errors) {
		await collectionErrorRepository.create({
			collectionRunId: runId,
			sourceId: source.id,
			errorCode: error.code,
			message: error.message,
			occurredAt: now,
			recoverable: error.recoverable
		});
	}
	const failed = result.status === 'FAILED';
	// Failed attempts count too: the limit protects the source, whatever the outcome.
	const minInterval = SOURCE_CATALOG[source.slug].minIntervalMinutes;
	const nextCollectionAt = minInterval
		? new Date(Date.parse(now) + minInterval * 60_000).toISOString()
		: undefined;
	// The user may have paused the source while it was collecting; that choice wins.
	const current = await jobSourceRepository.getById(source.id);
	await jobSourceRepository.update(source.id, {
		...(failed ? {} : { lastCollectedAt: now }),
		nextCollectionAt,
		lastError: result.errors[0]?.message,
		...(current?.isEnabled === false ? {} : { status: failed ? 'ERROR' : 'ACTIVE' })
	});
	return { source, result, persisted };
}

function finalStatus(outcomes: SourceOutcome[], cancelled: boolean): CollectionRun['status'] {
	if (cancelled) return 'CANCELLED';
	const succeeded = outcomes.filter((outcome) => outcome.result.status !== 'FAILED').length;
	const clean = outcomes.every((outcome) => outcome.result.status === 'COMPLETED');
	if (clean) return 'COMPLETED';
	return succeeded > 0 ? 'PARTIAL' : 'FAILED';
}

/**
 * One collection pass over the enabled, supported sources (COLLECTION_STRATEGY.md §7). Sources
 * run independently: a failing source is recorded and the others continue. Only one run can
 * be active per tab, and per browser where the Web Locks API exists.
 */
export async function collectJobs(options: CollectOptions = {}): Promise<CollectionRun> {
	if (running) {
		throw new AppError('CONFLICT', 'A collection is already running', {
			userMessage: 'A job collection is already running.'
		});
	}
	running = true;
	try {
		const locks = globalThis.navigator?.locks;
		if (!locks) return await run(options);
		return await locks.request(DATA_LOCK_NAME, { ifAvailable: true }, (lock) => {
			if (!lock) {
				throw new AppError('CONFLICT', 'The data lock is held by another writer', {
					userMessage: 'A job collection or data import is already in progress.'
				});
			}
			return run(options);
		});
	} finally {
		running = false;
	}
}

async function run(options: CollectOptions): Promise<CollectionRun> {
	const { signal, sourceIds, onprogress, concurrency = 2 } = options;
	const enabled = (await jobSourceRepository.ensureDefaults()).filter(
		(source) => isCollectable(source) && (!sourceIds || sourceIds.includes(source.id))
	);
	if (enabled.length === 0) {
		throw new AppError('VALIDATION_ERROR', 'No enabled source to collect from', {
			userMessage: 'Enable at least one source to collect jobs.'
		});
	}
	const now = Date.now();
	const sources = enabled.filter((source) => isSourceDue(source, now));
	const waiting = enabled.filter((source) => !isSourceDue(source, now));
	if (sources.length === 0) {
		const next = waiting.map((source) => source.nextCollectionAt!).sort()[0];
		throw new AppError('CONFLICT', 'Every enabled source is inside its minimum interval', {
			userMessage: `These sources were collected recently and limit how often they can be requested. Try again after ${formatTime(next)}.`
		});
	}
	for (const source of waiting) onprogress?.(source, 'SKIPPED');

	const startedAt = getCurrentTimestamp();
	// Holding the lock means no other run is active: a RUNNING run was left by a closed tab.
	for (const stale of await collectionRunRepository.listByStatus('RUNNING')) {
		await collectionRunRepository.update(stale.id, { status: 'CANCELLED', completedAt: startedAt });
	}
	const collectionRun = await collectionRunRepository.create({
		status: 'RUNNING',
		startedAt,
		sourceIds: sources.map((source) => source.id),
		statistics: {
			totalSources: sources.length,
			successfulSources: 0,
			failedSources: 0,
			jobsFound: 0,
			jobsCreated: 0,
			jobsUpdated: 0,
			duplicatesSkipped: 0
		},
		errors: []
	});

	const outcomes: SourceOutcome[] = [];
	try {
		await eachLimited(sources, concurrency, async (source) => {
			if (signal?.aborted) return;
			onprogress?.(source, 'COLLECTING');
			const outcome = await collectSource(source, options, collectionRun.id);
			outcomes.push(outcome);
			onprogress?.(source, signal?.aborted ? 'CANCELLED' : outcome.result.status);
		});
	} catch (error) {
		// Only bookkeeping writes can get here; the run must still be closed.
		console.error('[collect-jobs] Collection run failed', error);
		await collectionRunRepository.update(collectionRun.id, {
			status: 'FAILED',
			completedAt: getCurrentTimestamp(),
			errors: [getUserMessage(error)]
		});
		throw error;
	}

	const sum = (pick: (outcome: SourceOutcome) => number) =>
		outcomes.reduce((total, outcome) => total + pick(outcome), 0);
	const failedSources = outcomes.filter((outcome) => outcome.result.status === 'FAILED').length;
	return collectionRunRepository.update(collectionRun.id, {
		status: finalStatus(outcomes, Boolean(signal?.aborted)),
		completedAt: getCurrentTimestamp(),
		statistics: {
			totalSources: sources.length,
			successfulSources: outcomes.length - failedSources,
			failedSources,
			jobsFound: sum((outcome) => outcome.result.statistics.jobsFound),
			jobsCreated: sum((outcome) => outcome.persisted.created),
			jobsUpdated: sum((outcome) => outcome.persisted.updated),
			duplicatesSkipped: sum((outcome) => outcome.persisted.duplicates)
		},
		errors: outcomes.flatMap((outcome) =>
			outcome.result.errors.map((error) => `${outcome.source.name}: ${error.message}`)
		)
	});
}
