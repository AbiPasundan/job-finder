import { createRepository } from '#shared/lib/database';
import {
	jobSchema,
	jobSourceRecordSchema,
	type Job,
	type JobSourceRecord
} from '../model/job.schema';

const jobs = createRepository<Job>('jobs', jobSchema);
const jobSourceRecords = createRepository<JobSourceRecord>(
	'jobSourceRecords',
	jobSourceRecordSchema
);

export const jobRepository = {
	...jobs,
	findByDeduplicationKey: (key: string) =>
		jobs.query((table) => table.where('deduplicationKey').equals(key).toArray()),
	countByStatus: async (statuses: Job['status'][]) =>
		(await jobs.query((table) => table.where('status').anyOf(statuses).toArray())).length,
	findByCanonicalUrl: (url: string) =>
		jobs.query((table) => table.where('canonicalUrl').equals(url).toArray())
};

export const jobSourceRecordRepository = {
	...jobSourceRecords,
	/** The strongest deduplication key (DATA_MODEL.md §8.1). */
	findBySourceAndExternalId: async (sourceId: string, externalId: string) =>
		(
			await jobSourceRecords.query((table) =>
				table.where('[sourceId+externalId]').equals([sourceId, externalId]).toArray()
			)
		)[0],
	/** Fallback identity for sources without external IDs. */
	findBySourceAndUrl: async (sourceId: string, originalUrl: string) =>
		(
			await jobSourceRecords.query((table) =>
				table
					.where('originalUrl')
					.equals(originalUrl)
					.filter((record) => record.sourceId === sourceId)
					.toArray()
			)
		)[0],
	listByJob: (jobId: string) =>
		jobSourceRecords.query((table) => table.where('jobId').equals(jobId).toArray())
};
