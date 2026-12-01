import { strFromU8, unzipSync } from 'fflate';
import { z } from 'zod';
import { applicationRepository, applicationSchema } from '#entities/application';
import { candidateProfileRepository, candidateProfileSchema } from '#entities/candidate-profile';
import {
	collectionErrorRepository,
	collectionErrorSchema,
	collectionRunRepository,
	collectionRunSchema
} from '#entities/collection-run';
import {
	jobRepository,
	jobSchema,
	jobSourceRecordRepository,
	jobSourceRecordSchema
} from '#entities/job';
import { jobPreferenceRepository, jobPreferenceSchema } from '#entities/job-preference';
import { jobSourceRepository, jobSourceSchema, type JobSource } from '#entities/job-source';
import { matchResultRepository, matchResultSchema } from '#entities/match-result';
import { resumeRepository, resumeSchema } from '#entities/resume';
import { APP_NAME } from '#shared/config';
import {
	runInTransaction,
	withDataLock,
	type Repository,
	type TableName
} from '#shared/lib/database';
import { AppError } from '#shared/lib/errors';
import type { BaseEntity } from '#shared/types';
import {
	BACKUP_FORMAT_VERSION,
	BACKUP_JSON_NAME,
	CV_FOLDER,
	cvFileName,
	type BackupMetadata
} from './backup-export';

export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;
const MAX_CV_BYTES = 10 * 1024 * 1024;
const MAX_PROBLEMS = 50;

/**
 * Tables in dependency order: a record is checked after the records it refers to, so a
 * rejected parent also rejects its children.
 */
export const IMPORT_TABLES = [
	'jobSources',
	'jobs',
	'jobSourceRecords',
	'resumes',
	'candidateProfiles',
	'jobPreferences',
	'matchResults',
	'applications',
	'collectionRuns',
	'collectionErrors'
] as const satisfies readonly TableName[];
export type ImportTable = (typeof IMPORT_TABLES)[number];

export const IMPORT_TABLE_LABELS: Record<ImportTable, string> = {
	jobSources: 'Source settings',
	jobs: 'Jobs',
	jobSourceRecords: 'Job source records',
	resumes: 'CV files',
	candidateProfiles: 'Candidate profile',
	jobPreferences: 'Job preferences',
	matchResults: 'Match results',
	applications: 'Applications',
	collectionRuns: 'Collection runs',
	collectionErrors: 'Collection errors'
};

type Entity = BaseEntity & Record<string, unknown>;

const TABLES: Record<ImportTable, { schema: z.ZodType; repository: Repository<never> }> = {
	jobSources: { schema: jobSourceSchema, repository: jobSourceRepository as never },
	jobs: { schema: jobSchema, repository: jobRepository as never },
	jobSourceRecords: {
		schema: jobSourceRecordSchema,
		repository: jobSourceRecordRepository as never
	},
	resumes: { schema: resumeSchema, repository: resumeRepository as never },
	candidateProfiles: {
		schema: candidateProfileSchema,
		repository: candidateProfileRepository as never
	},
	jobPreferences: { schema: jobPreferenceSchema, repository: jobPreferenceRepository as never },
	matchResults: { schema: matchResultSchema, repository: matchResultRepository as never },
	applications: { schema: applicationSchema, repository: applicationRepository as never },
	collectionRuns: { schema: collectionRunSchema, repository: collectionRunRepository as never },
	collectionErrors: {
		schema: collectionErrorSchema,
		repository: collectionErrorRepository as never
	}
};

export interface BackupFile {
	payload: unknown;
	/** CV file bytes by archive path, present only in a ZIP backup. */
	cvFiles: Map<string, Uint8Array>;
}

const invalidFile = (message: string, cause?: unknown) =>
	new AppError('VALIDATION_ERROR', message, { userMessage: message, cause });

const isZip = (bytes: Uint8Array) =>
	bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;

/** Reads a `.json` export or a `.zip` backup. Nothing is written. */
export async function readBackupFile(file: Blob): Promise<BackupFile> {
	if (file.size > MAX_BACKUP_BYTES) {
		throw invalidFile('This file is too large to be a Job Finder backup.');
	}
	const bytes = new Uint8Array(await file.arrayBuffer());
	let json: string;
	const cvFiles = new Map<string, Uint8Array>();
	if (isZip(bytes)) {
		let entries: Record<string, Uint8Array>;
		try {
			// Only the expected entries are extracted, and oversized CVs never are.
			entries = unzipSync(bytes, {
				filter: (entry) =>
					entry.name === BACKUP_JSON_NAME ||
					(entry.name.startsWith(CV_FOLDER) && entry.originalSize <= MAX_CV_BYTES)
			});
		} catch (error) {
			throw invalidFile('This ZIP file is damaged or not a Job Finder backup.', error);
		}
		if (!entries[BACKUP_JSON_NAME]) {
			throw invalidFile('This ZIP file does not contain a Job Finder backup.');
		}
		json = strFromU8(entries[BACKUP_JSON_NAME]);
		for (const [name, content] of Object.entries(entries)) {
			if (name !== BACKUP_JSON_NAME) cvFiles.set(name, content);
		}
	} else {
		json = new TextDecoder().decode(bytes);
	}
	try {
		return { payload: JSON.parse(json), cvFiles };
	} catch (error) {
		throw invalidFile('This file is not valid JSON.', error);
	}
}

const envelopeSchema = z.object({
	metadata: z.object({
		appName: z.literal(APP_NAME),
		formatVersion: z.number().int().positive(),
		exportedAt: z.string(),
		appVersion: z.string(),
		includesCvFiles: z.boolean().optional()
	}),
	data: z.object(
		Object.fromEntries(
			IMPORT_TABLES.map((table) => [table, z.array(z.unknown()).default([])])
		) as Record<ImportTable, z.ZodDefault<z.ZodArray<z.ZodUnknown>>>
	)
});

export interface TableSummary {
	/** New records. */
	add: number;
	/** Records the backup holds in a newer version. */
	update: number;
	/** Identical to what is stored. */
	unchanged: number;
	/** Stored data is newer or takes precedence: kept as it is. */
	keptLocal: number;
	/** Invalid or unrelated records that will not be imported. */
	rejected: number;
}

export interface ImportPlan {
	metadata: BackupMetadata;
	summary: Record<ImportTable, TableSummary>;
	/** First problems found, for the preview; `problemCount` is the full number. */
	problems: string[];
	problemCount: number;
	records: Record<ImportTable, Entity[]>;
	/** The file the plan was made from; the import re-checks it against the data at that time. */
	file: BackupFile;
}

const emptySummary = (): TableSummary => ({
	add: 0,
	update: 0,
	unchanged: 0,
	keptLocal: 0,
	rejected: 0
});

/**
 * Validates a backup against the stored data and decides, per record, what an import would do
 * (DATA_MODEL.md §12.3–12.4). Merge only: stored records are never deleted, and a stored
 * record that is newer than the backup's copy is kept. Nothing is written.
 */
export async function planImport(file: BackupFile): Promise<ImportPlan> {
	const envelope = envelopeSchema.safeParse(file.payload);
	if (!envelope.success) {
		throw invalidFile('This file is not a Job Finder backup or it is damaged.', envelope.error);
	}
	const { metadata, data } = envelope.data;
	if (metadata.formatVersion > BACKUP_FORMAT_VERSION) {
		throw invalidFile(
			'This backup was made by a newer version of Job Finder. Update the app first.'
		);
	}

	const summary = Object.fromEntries(IMPORT_TABLES.map((t) => [t, emptySummary()])) as Record<
		ImportTable,
		TableSummary
	>;
	const records = Object.fromEntries(IMPORT_TABLES.map((t) => [t, []])) as unknown as Record<
		ImportTable,
		Entity[]
	>;
	const problems: string[] = [];
	let problemCount = 0;
	const reject = (table: ImportTable, message: string) => {
		summary[table].rejected += 1;
		problemCount += 1;
		if (problems.length < MAX_PROBLEMS) problems.push(`${IMPORT_TABLE_LABELS[table]}: ${message}`);
	};

	// Ids that will exist after the import, per table: stored ones plus accepted ones.
	const available = Object.fromEntries(IMPORT_TABLES.map((t) => [t, new Set<string>()])) as Record<
		ImportTable,
		Set<string>
	>;
	// Seed this device's sources first, so platform matching below never races the scheduler.
	await jobSourceRepository.ensureDefaults();
	const local = new Map<ImportTable, Map<string, Entity>>();
	for (const table of IMPORT_TABLES) {
		const stored = new Map<string, Entity>();
		// shortcut: holds every stored record while planning; fine for a personal dataset, stream
		// per table if imports of very large collections become slow.
		await TABLES[table].repository.each((entity: Entity) => stored.set(entity.id, entity));
		local.set(table, stored);
		for (const id of stored.keys()) available[table].add(id);
	}

	// Every install seeds its own source ids, so sources are matched by platform instead.
	const sourceIdMap = new Map<string, string>();
	const localSourcesBySlug = new Map(
		[...local.get('jobSources')!.values()].map((source) => [
			(source as unknown as JobSource).slug,
			source
		])
	);
	for (const raw of data.jobSources as Partial<JobSource>[]) {
		const match = raw?.slug && localSourcesBySlug.get(raw.slug);
		if (match && raw.id && match.id !== raw.id) sourceIdMap.set(raw.id, match.id);
	}
	const mapSource = (id: string) => sourceIdMap.get(id) ?? id;

	// The same posting may already be stored under another id, e.g. collected again after a
	// reset. Source + external ID (or original URL) identifies it, as in collection (§9.1).
	const recordKey = (sourceId: string, externalId: unknown, originalUrl: unknown) =>
		`${sourceId}|${externalId ?? `url:${originalUrl}`}`;
	const localRecords = new Map(
		[...local.get('jobSourceRecords')!.values()].map((record) => [
			recordKey(record.sourceId as string, record.externalId, record.originalUrl),
			record
		])
	);
	const recordIdMap = new Map<string, string>();
	const jobIdMap = new Map<string, string>();
	for (const raw of data.jobSourceRecords as Partial<Entity>[]) {
		if (!raw?.id || typeof raw.sourceId !== 'string' || typeof raw.jobId !== 'string') continue;
		const twin = localRecords.get(
			recordKey(mapSource(raw.sourceId), raw.externalId, raw.originalUrl)
		);
		if (!twin || twin.id === raw.id) continue;
		recordIdMap.set(raw.id, twin.id);
		if (twin.jobId !== raw.jobId) jobIdMap.set(raw.jobId, twin.jobId as string);
	}
	const mapJob = (id: string) => jobIdMap.get(id) ?? id;
	const mapRecord = (id: string) => recordIdMap.get(id) ?? id;
	// Unique keys besides the id: one application per job, one match per job and profile.
	const applicationJobs = new Set([...local.get('applications')!.values()].map((a) => a.jobId));
	const matchPairs = new Set(
		[...local.get('matchResults')!.values()].map((m) => `${m.jobId}|${m.profileId}`)
	);

	for (const table of IMPORT_TABLES) {
		const seen = new Set<string>();
		const stored = local.get(table)!;
		for (const raw of data[table]) {
			let candidate = raw;
			if (table === 'resumes' && raw && typeof raw === 'object') {
				const resume = raw as { id?: string; fileType?: 'PDF' | 'DOCX' };
				const bytes =
					resume.id && resume.fileType
						? file.cvFiles.get(cvFileName({ id: resume.id, fileType: resume.fileType }))
						: undefined;
				if (!bytes) {
					reject(
						table,
						`"${(raw as { name?: string }).name ?? 'CV'}" has no file in this backup; use a ZIP backup to restore CV files.`
					);
					continue;
				}
				const type =
					resume.fileType === 'PDF'
						? 'application/pdf'
						: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
				candidate = { ...raw, fileBlob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type }) };
			}
			const parsed = TABLES[table].schema.safeParse(candidate);
			if (!parsed.success) {
				reject(
					table,
					`a record failed validation (${parsed.error.issues[0]?.message ?? 'invalid'}).`
				);
				continue;
			}
			let entity = parsed.data as Entity;
			if (seen.has(entity.id)) {
				reject(table, `record ${entity.id} appears more than once.`);
				continue;
			}
			seen.add(entity.id);

			// Rewrite references to sources and check every relation (DATA_MODEL.md §13).
			const missing = (what: string) =>
				reject(table, `${what} is neither in the backup nor on this device.`);
			if (table === 'jobSources') {
				const match = localSourcesBySlug.get((entity as unknown as JobSource).slug);
				if (match && match.id !== entity.id) {
					entity = { ...entity, id: match.id, createdAt: match.createdAt };
				}
			} else if (table === 'jobs') {
				const twinId = jobIdMap.get(entity.id);
				entity = {
					...entity,
					id: mapJob(entity.id),
					sourceIds: (entity.sourceIds as string[]).map(mapSource),
					sourceRecordIds: (entity.sourceRecordIds as string[]).map(mapRecord)
				};
				const twin = twinId && stored.get(twinId);
				if (twin) {
					// Same posting stored twice: keep the newer collected data, restore the user's
					// status only where this device still has the default, and link every source.
					const newer = entity.updatedAt > twin.updatedAt ? entity : twin;
					const merged: Entity = {
						...newer,
						id: twin.id,
						createdAt: twin.createdAt,
						status: twin.status === 'NEW' ? entity.status : twin.status,
						sourceIds: [
							...new Set([...(twin.sourceIds as string[]), ...(entity.sourceIds as string[])])
						],
						sourceRecordIds: [
							...new Set([
								...(twin.sourceRecordIds as string[]),
								...(entity.sourceRecordIds as string[])
							])
						]
					};
					const changed =
						JSON.stringify({ ...merged, updatedAt: '' }) !==
						JSON.stringify({ ...twin, updatedAt: '' });
					summary[table][changed ? 'update' : 'unchanged'] += 1;
					if (changed) records[table].push(merged);
					continue;
				}
			} else if (table === 'jobSourceRecords') {
				entity = {
					...entity,
					id: mapRecord(entity.id),
					jobId: mapJob(entity.jobId as string),
					sourceId: mapSource(entity.sourceId as string)
				};
				if (!available.jobs.has(entity.jobId as string)) {
					missing('its job');
					continue;
				}
				if (!available.jobSources.has(entity.sourceId as string)) {
					missing('its source');
					continue;
				}
			} else if (table === 'candidateProfiles' || table === 'applications') {
				if (table === 'applications') entity = { ...entity, jobId: mapJob(entity.jobId as string) };
				// A missing CV reference is cleared rather than rejecting the whole record.
				const key = table === 'candidateProfiles' ? 'activeResumeId' : 'resumeId';
				if (entity[key] && !available.resumes.has(entity[key] as string)) {
					entity = { ...entity, [key]: undefined };
				}
				if (table === 'applications' && !available.jobs.has(entity.jobId as string)) {
					missing('its job');
					continue;
				}
			} else if (table === 'matchResults') {
				entity = { ...entity, jobId: mapJob(entity.jobId as string) };
				if (!available.jobs.has(entity.jobId as string)) {
					missing('its job');
					continue;
				}
				if (!available.candidateProfiles.has(entity.profileId as string)) {
					missing('its profile');
					continue;
				}
			} else if (table === 'collectionRuns') {
				entity = { ...entity, sourceIds: (entity.sourceIds as string[]).map(mapSource) };
			} else if (table === 'collectionErrors') {
				entity = { ...entity, sourceId: mapSource(entity.sourceId as string) };
				if (!available.collectionRuns.has(entity.collectionRunId as string)) {
					missing('its collection run');
					continue;
				}
			}

			const existing = stored.get(entity.id);
			if (!existing) {
				// One profile and one preference set: an existing one is never replaced by another.
				const singleton = table === 'candidateProfiles' || table === 'jobPreferences';
				const uniqueClash =
					(singleton && (stored.size > 0 || records[table].length > 0)) ||
					(table === 'applications' && applicationJobs.has(entity.jobId)) ||
					(table === 'matchResults' && matchPairs.has(`${entity.jobId}|${entity.profileId}`));
				if (uniqueClash) {
					summary[table].keptLocal += 1;
					continue;
				}
				summary[table].add += 1;
			} else if (existing.updatedAt === entity.updatedAt) {
				summary[table].unchanged += 1;
				available[table].add(entity.id);
				continue;
			} else if (
				existing.updatedAt > entity.updatedAt &&
				// A source still as seeded on this device takes the backup's settings (company lists).
				!(table === 'jobSources' && existing.createdAt === existing.updatedAt)
			) {
				summary[table].keptLocal += 1;
				continue;
			} else {
				summary[table].update += 1;
			}
			records[table].push(entity);
			available[table].add(entity.id);
			if (table === 'applications') applicationJobs.add(entity.jobId);
			if (table === 'matchResults') matchPairs.add(`${entity.jobId}|${entity.profileId}`);
		}
	}

	return {
		metadata: { ...metadata, includesCvFiles: metadata.includesCvFiles ?? false },
		summary,
		problems,
		problemCount,
		records,
		file
	};
}

/** Total number of records an import would write. */
export const countWrites = (plan: ImportPlan) =>
	IMPORT_TABLES.reduce((sum, t) => sum + plan.summary[t].add + plan.summary[t].update, 0);

/**
 * Imports a previewed backup. Data may have changed since the preview (a collection run, for
 * example), so the plan is made again and written in one transaction: either every record is
 * stored or none is (DATA_MODEL.md §12.3). The data lock keeps a collection from writing in
 * between. Returns the number of records written.
 */
export async function applyImport(preview: ImportPlan): Promise<number> {
	return withDataLock(async () => {
		const plan = await planImport(preview.file);
		await runInTransaction('rw', [...IMPORT_TABLES], async () => {
			for (const table of IMPORT_TABLES) {
				if (plan.records[table].length > 0) {
					await TABLES[table].repository.bulkPut(plan.records[table] as never[]);
				}
			}
		});
		return countWrites(plan);
	});
}
