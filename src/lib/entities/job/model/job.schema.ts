import { z } from 'zod';
import {
	baseEntitySchema,
	employmentTypeSchema,
	experienceLevelSchema,
	geoLocationSchema,
	httpUrlSchema,
	idSchema,
	jobStatusSchema,
	salaryRangeSchema,
	timestampSchema,
	workModeSchema
} from '#shared/lib/validation';

const requiredText = z.string().trim().min(1);

/** A normalized job listing (DATA_MODEL.md §4.1). */
export const jobSchema = baseEntitySchema.extend({
	title: requiredText,
	company: requiredText,
	description: z.string(),
	descriptionText: z.string().optional(),
	location: geoLocationSchema.extend({
		isWorldwide: z.boolean().optional(),
		raw: z.string().optional()
	}),
	workMode: workModeSchema,
	employmentType: employmentTypeSchema,
	experienceLevel: experienceLevelSchema,
	salary: salaryRangeSchema.and(z.object({ isEstimated: z.boolean() })).optional(),
	requirements: z.object({
		skills: z.array(z.string()),
		qualifications: z.array(z.string()),
		experience: z.string().optional(),
		education: z.string().optional()
	}),
	benefits: z.array(z.string()).optional(),
	applicationUrl: httpUrlSchema,
	/** Normalized application URL, the second deduplication key (DATA_MODEL.md §8.1). */
	canonicalUrl: httpUrlSchema.optional(),
	postedAt: timestampSchema.optional(),
	expiresAt: timestampSchema.optional(),
	status: jobStatusSchema,
	isActive: z.boolean(),
	firstCollectedAt: timestampSchema,
	lastCollectedAt: timestampSchema,
	sourceIds: z.array(idSchema),
	sourceRecordIds: z.array(idSchema),
	deduplicationKey: requiredText
});
export type Job = z.infer<typeof jobSchema>;

/** The original listing as one source delivered it (DATA_MODEL.md §4.2). */
export const jobSourceRecordSchema = baseEntitySchema.extend({
	jobId: idSchema,
	sourceId: idSchema,
	externalId: z.string().min(1).optional(),
	originalUrl: httpUrlSchema,
	rawData: z.record(z.string(), z.unknown()),
	collectedAt: timestampSchema,
	lastSeenAt: timestampSchema,
	contentHash: requiredText
});
export type JobSourceRecord = z.infer<typeof jobSourceRecordSchema>;
