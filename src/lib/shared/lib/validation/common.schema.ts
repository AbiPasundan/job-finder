import { z } from 'zod';
import {
	APPLICATION_STATUSES,
	COLLECTION_STATUSES,
	EMPLOYMENT_TYPES,
	EXPERIENCE_LEVELS,
	JOB_STATUSES,
	SALARY_PERIODS,
	SOURCE_STATUSES,
	WORK_MODES
} from '../../types';

export const idSchema = z.uuid();

/** ISO 8601 in UTC (`Z`), the only timestamp format that is persisted. */
export const timestampSchema = z.iso.datetime();

export const baseEntitySchema = z.object({
	id: idSchema,
	createdAt: timestampSchema,
	updatedAt: timestampSchema
});

/** Web links only: `javascript:`, `data:` and other schemes are never stored or rendered. */
export const httpUrlSchema = z.url({ protocol: /^https?$/ });

/** `YYYY`, `YYYY-MM` or `YYYY-MM-DD`, for CV periods that are often known only to the month. */
export const partialDateSchema = z
	.string()
	.regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, 'Use YYYY, YYYY-MM or YYYY-MM-DD.');

export const jobStatusSchema = z.enum(JOB_STATUSES);
export const employmentTypeSchema = z.enum(EMPLOYMENT_TYPES);
export const workModeSchema = z.enum(WORK_MODES);
export const experienceLevelSchema = z.enum(EXPERIENCE_LEVELS);
export const salaryPeriodSchema = z.enum(SALARY_PERIODS);
export const sourceStatusSchema = z.enum(SOURCE_STATUSES);
export const collectionStatusSchema = z.enum(COLLECTION_STATUSES);
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

export const geoLocationSchema = z.object({
	city: z.string().optional(),
	region: z.string().optional(),
	country: z.string().optional()
});

const amountSchema = z.number().nonnegative().finite();

export const salaryRangeSchema = z
	.object({
		min: amountSchema.optional(),
		max: amountSchema.optional(),
		currency: z.string().optional(),
		period: salaryPeriodSchema
	})
	.refine(
		(salary) => salary.min === undefined || salary.max === undefined || salary.min <= salary.max,
		{
			message: 'The minimum salary cannot be higher than the maximum.',
			path: ['min']
		}
	);
