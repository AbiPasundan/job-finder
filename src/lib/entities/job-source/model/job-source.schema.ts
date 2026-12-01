import { z } from 'zod';
import { baseEntitySchema, sourceStatusSchema, timestampSchema } from '#shared/lib/validation';

export const JOB_SOURCE_SLUGS = [
	'linkedin',
	'glints',
	'indeed',
	'remoteok',
	'weworkremotely',
	'wellfound',
	'jobicy',
	'arbeitnow',
	'remotive',
	'himalayas'
] as const;
export type JobSourceSlug = (typeof JOB_SOURCE_SLUGS)[number];

/**
 * Configuration of one job platform (DATA_MODEL.md §4.6). Never holds API keys, cookies or
 * other credentials.
 */
export const jobSourceSchema = baseEntitySchema.extend({
	name: z.string().trim().min(1),
	slug: z.enum(JOB_SOURCE_SLUGS),
	status: sourceStatusSchema,
	isEnabled: z.boolean(),
	lastCollectedAt: timestampSchema.optional(),
	nextCollectionAt: timestampSchema.optional(),
	lastError: z.string().optional(),
	configuration: z.object({
		searchKeywords: z.array(z.string()),
		locations: z.array(z.string()),
		maxResults: z.number().int().positive().optional()
	})
});
export type JobSource = z.infer<typeof jobSourceSchema>;

/** The user-editable collection settings of one source (COLLECTION_STRATEGY.md §5). */
export type SourceConfiguration = JobSource['configuration'];
