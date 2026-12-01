import { createRepository } from '#shared/lib/database';
import {
	collectionErrorSchema,
	collectionRunSchema,
	type CollectionError,
	type CollectionRun
} from '../model/collection-run.schema';

const runs = createRepository<CollectionRun>('collectionRuns', collectionRunSchema);
const errors = createRepository<CollectionError>('collectionErrors', collectionErrorSchema);

export const collectionRunRepository = {
	...runs,
	/** Newest first. */
	listRecent: (limit: number) =>
		runs.query((table) => table.orderBy('startedAt').reverse().limit(limit).toArray()),
	listByStatus: (status: CollectionRun['status']) =>
		runs.query((table) => table.where('status').equals(status).toArray())
};

export const collectionErrorRepository = {
	...errors,
	listByRun: (collectionRunId: string) =>
		errors.query((table) => table.where('collectionRunId').equals(collectionRunId).toArray())
};
