import { z } from 'zod';
import {
	baseEntitySchema,
	employmentTypeSchema,
	experienceLevelSchema,
	salaryRangeSchema,
	workModeSchema
} from '#shared/lib/validation';

/** Search and matching preferences; the MVP keeps one (DATA_MODEL.md §4.5, §6.3). */
export const jobPreferenceSchema = baseEntitySchema.extend({
	targetRoles: z.array(z.string()),
	targetCountries: z.array(z.string()),
	/** Cities or regions the user would like to work in; optional so older records stay valid. */
	preferredLocations: z.array(z.string()).optional(),
	excludedCountries: z.array(z.string()),
	workModes: z.array(workModeSchema),
	employmentTypes: z.array(employmentTypeSchema),
	experienceLevels: z.array(experienceLevelSchema),
	requiredSkills: z.array(z.string()),
	preferredSkills: z.array(z.string()),
	excludedKeywords: z.array(z.string()),
	salary: salaryRangeSchema.optional(),
	minimumMatchScore: z.number().min(0).max(100),
	includeUnknownInformation: z.boolean()
});
export type JobPreference = z.infer<typeof jobPreferenceSchema>;
