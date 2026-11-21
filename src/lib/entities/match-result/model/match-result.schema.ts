import { z } from 'zod';
import { baseEntitySchema, idSchema, timestampSchema } from '#shared/lib/validation';

export const MATCH_RECOMMENDATIONS = [
	'EXCELLENT_MATCH',
	'GOOD_MATCH',
	'POTENTIAL_MATCH',
	'LOW_MATCH'
] as const;
export type MatchRecommendation = (typeof MATCH_RECOMMENDATIONS)[number];

const percentage = z.number().min(0).max(100);

/** The latest match of one job against one profile (DATA_MODEL.md §4.7, §6.5). */
export const matchResultSchema = baseEntitySchema.extend({
	jobId: idSchema,
	profileId: idSchema,
	score: percentage,
	categoryScores: z.object({
		skills: percentage,
		experience: percentage,
		location: percentage,
		employmentType: percentage,
		salary: percentage
	}),
	matchedSkills: z.array(z.string()),
	missingSkills: z.array(z.string()),
	matchedRequirements: z.array(z.string()),
	missingRequirements: z.array(z.string()),
	reasons: z.array(z.string()),
	warnings: z.array(z.string()),
	recommendation: z.enum(MATCH_RECOMMENDATIONS),
	matchingVersion: z.string().min(1),
	profileUpdatedAt: timestampSchema,
	calculatedAt: timestampSchema
});
export type MatchResult = z.infer<typeof matchResultSchema>;
