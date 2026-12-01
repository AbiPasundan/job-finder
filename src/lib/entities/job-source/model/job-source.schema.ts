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
	'himalayas',
	'greenhouse',
	'lever',
	'ashby'
] as const;
export type JobSourceSlug = (typeof JOB_SOURCE_SLUGS)[number];

/** Most companies one company-board source collects from (TASKS.md D28). */
export const MAX_COMPANIES = 25;

/**
 * A company's board name as it appears in its job board URL. Only URL-safe characters are
 * allowed because the token becomes part of an API path.
 */
export const companyTokenSchema = z
	.string()
	.trim()
	.min(1, 'Enter the board name.')
	.max(100, 'Use at most 100 characters.')
	.regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/, 'Use only letters, digits, ".", "_" and "-".');

/** One company whose job board is collected (Greenhouse, Lever, Ashby; TASKS.md D27). */
export const companyBoardSchema = z.object({
	token: companyTokenSchema,
	name: z.string().trim().min(1, 'Enter the company name.').max(100, 'Use at most 100 characters.')
});
export type CompanyBoard = z.infer<typeof companyBoardSchema>;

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
		maxResults: z.number().int().positive().optional(),
		// Optional and not indexed, so older records and backups need no migration (D27).
		companies: z.array(companyBoardSchema).max(MAX_COMPANIES).optional()
	})
});
export type JobSource = z.infer<typeof jobSourceSchema>;

/** The user-editable collection settings of one source (COLLECTION_STRATEGY.md §5). */
export type SourceConfiguration = JobSource['configuration'];
