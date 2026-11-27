import { z } from 'zod';
import { baseEntitySchema, idSchema, timestampSchema } from '#shared/lib/validation';

export const MATCH_RECOMMENDATIONS = [
	'EXCELLENT_MATCH',
	'GOOD_MATCH',
	'POTENTIAL_MATCH',
	'LOW_MATCH'
] as const;
export type MatchRecommendation = (typeof MATCH_RECOMMENDATIONS)[number];

export const MATCH_CATEGORIES = [
	'skills',
	'experience',
	'location',
	'employmentType',
	'salary'
] as const;
export type MatchCategory = (typeof MATCH_CATEGORIES)[number];

export const ELIGIBILITY_STATUSES = [
	'ELIGIBLE',
	'NOT_ELIGIBLE',
	'UNKNOWN',
	'REQUIRES_SPONSORSHIP',
	'REQUIRES_RELOCATION'
] as const;
export type EligibilityStatus = (typeof ELIGIBILITY_STATUSES)[number];

export const CONFIDENCE_LEVELS = ['HIGH', 'MEDIUM', 'LOW'] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

const percentage = z.number().min(0).max(100);
/** `null` means the category could not be evaluated (MATCHING_RULES.md §3.4). */
const categoryScore = percentage.nullable();

/** The latest match of one job against one profile (DATA_MODEL.md §4.7, MATCHING_RULES.md §13). */
export const matchResultSchema = baseEntitySchema.extend({
	jobId: idSchema,
	profileId: idSchema,
	/** `null` when no category could be evaluated: no score is invented. */
	score: percentage.nullable(),
	categoryScores: z.object({
		skills: categoryScore,
		experience: categoryScore,
		location: categoryScore,
		employmentType: categoryScore,
		salary: categoryScore
	}),
	confidence: z.object({
		score: percentage,
		level: z.enum(CONFIDENCE_LEVELS),
		evaluatedCategories: z.array(z.enum(MATCH_CATEGORIES)),
		unknownCategories: z.array(z.enum(MATCH_CATEGORIES))
	}),
	recommendation: z.enum(MATCH_RECOMMENDATIONS).nullable(),
	eligibilityStatus: z.enum(ELIGIBILITY_STATUSES),
	/** Hard-filter violations; a non-empty list keeps the job out of best matches. */
	exclusionReasons: z.array(z.string()),
	matchedSkills: z.array(z.string()),
	missingSkills: z.array(z.string()),
	positiveReasons: z.array(z.string()),
	negativeReasons: z.array(z.string()),
	warnings: z.array(z.string()),
	matchingVersion: z.string().min(1),
	/** Fingerprint of every input; an unchanged hash means no recalculation is needed. */
	inputHash: z.string().min(1),
	profileUpdatedAt: timestampSchema,
	calculatedAt: timestampSchema
});
export type MatchResult = z.infer<typeof matchResultSchema>;
