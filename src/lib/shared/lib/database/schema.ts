export const DATABASE_NAME = 'JobFinderDB';

export const TABLE_NAMES = [
	'jobs',
	'jobSourceRecords',
	'candidateProfiles',
	'resumes',
	'jobPreferences',
	'jobSources',
	'matchResults',
	'applications',
	'collectionRuns',
	'collectionErrors'
] as const;

export type TableName = (typeof TABLE_NAMES)[number];

/**
 * Dexie index definitions of database version 1 (DATA_MODEL.md §5.1). The first entry of each
 * table is the primary key, `&` marks a unique index, `*` a multi-entry index and `[a+b]` a
 * compound index. Only fields that are queried are indexed; booleans cannot be IndexedDB keys.
 */
export const SCHEMA_V1: Record<TableName, string> = {
	jobs: [
		'id',
		'status',
		'title',
		'company',
		'location.country',
		'workMode',
		'employmentType',
		'experienceLevel',
		'postedAt',
		'firstCollectedAt',
		'canonicalUrl',
		'deduplicationKey',
		'*sourceIds'
	].join(', '),
	jobSourceRecords: [
		'id',
		'jobId',
		'sourceId',
		'externalId',
		'originalUrl',
		'contentHash',
		'lastSeenAt',
		'[sourceId+externalId]'
	].join(', '),
	candidateProfiles: 'id, updatedAt',
	resumes: 'id, version, createdAt',
	jobPreferences: 'id, updatedAt',
	jobSources: 'id, &slug, status',
	matchResults: 'id, jobId, profileId, score, recommendation, calculatedAt, &[jobId+profileId]',
	applications: 'id, &jobId, status, appliedAt, updatedAt',
	collectionRuns: 'id, status, startedAt, completedAt',
	collectionErrors: 'id, collectionRunId, sourceId, occurredAt'
};
