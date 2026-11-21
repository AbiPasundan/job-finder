import { z } from 'zod';
import {
	baseEntitySchema,
	collectionStatusSchema,
	idSchema,
	timestampSchema
} from '#shared/lib/validation';

const count = z.number().int().nonnegative();

/** One job collection pass over the enabled sources (DATA_MODEL.md §4.9). */
export const collectionRunSchema = baseEntitySchema.extend({
	status: collectionStatusSchema,
	startedAt: timestampSchema,
	completedAt: timestampSchema.optional(),
	sourceIds: z.array(idSchema),
	statistics: z.object({
		totalSources: count,
		successfulSources: count,
		failedSources: count,
		jobsFound: count,
		jobsCreated: count,
		jobsUpdated: count,
		duplicatesSkipped: count
	}),
	errors: z.array(z.string())
});
export type CollectionRun = z.infer<typeof collectionRunSchema>;

/** Why one source failed during a collection run (DATA_MODEL.md §4.10). */
export const collectionErrorSchema = baseEntitySchema.extend({
	collectionRunId: idSchema,
	sourceId: idSchema,
	errorCode: z.string().optional(),
	message: z.string().min(1),
	occurredAt: timestampSchema,
	recoverable: z.boolean()
});
export type CollectionError = z.infer<typeof collectionErrorSchema>;
