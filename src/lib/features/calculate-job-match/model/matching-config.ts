import type { ConfidenceLevel, MatchCategory, MatchRecommendation } from '#entities/match-result';
import type { EmploymentType, ExperienceLevel } from '#shared/types';

/**
 * Version of the matching rules. Bump it whenever a rule, weight or threshold changes: stored
 * results of another version are recalculated (MATCHING_RULES.md §15).
 */
export const MATCHING_VERSION = '1.0.0';

/** Category weights, summing to 1 (MATCHING_RULES.md §3.1). */
export const CATEGORY_WEIGHTS: Record<MatchCategory, number> = {
	skills: 0.35,
	experience: 0.2,
	location: 0.2,
	employmentType: 0.15,
	salary: 0.1
};

/** Share of required and preferred skills inside the skills category (§4.3). */
export const SKILL_WEIGHTS = { required: 0.8, preferred: 0.2 };

/** Lowest score of each classification, highest first (§10). */
export const RECOMMENDATION_THRESHOLDS: [number, MatchRecommendation][] = [
	[85, 'EXCELLENT_MATCH'],
	[70, 'GOOD_MATCH'],
	[50, 'POTENTIAL_MATCH'],
	[0, 'LOW_MATCH']
];

/** Lowest confidence of each level, highest first (§11.2). */
export const CONFIDENCE_THRESHOLDS: [number, ConfidenceLevel][] = [
	[85, 'HIGH'],
	[60, 'MEDIUM'],
	[0, 'LOW']
];

/** Years of experience a job level usually asks for (§5.2, read in reverse). */
export const LEVEL_REQUIRED_YEARS: Record<Exclude<ExperienceLevel, 'UNKNOWN'>, number> = {
	ENTRY_LEVEL: 0,
	JUNIOR: 1,
	MID_LEVEL: 3,
	SENIOR: 6,
	LEAD: 9,
	EXECUTIVE: 10
};

export const EXPERIENCE_SCORES = { meets: 100, slightlyBelow: 75, significantlyBelow: 40 };
/** A gap up to this many years, or this share of the requirement, is "slightly below". */
export const SLIGHT_GAP = { years: 1, share: 0.25 };

export const LOCATION_SCORES = {
	eligible: 100,
	sameCity: 100,
	sameCountry: 90,
	relocationAccepted: 85,
	notEligible: 0
};

export const EMPLOYMENT_SCORES = { preferred: 100, compatible: 75, notPreferred: 30 };

/** Employment types that are close enough to count as "compatible" (§7.2). */
export const COMPATIBLE_EMPLOYMENT: Partial<Record<EmploymentType, EmploymentType[]>> = {
	CONTRACT: ['FREELANCE', 'TEMPORARY'],
	FREELANCE: ['CONTRACT'],
	TEMPORARY: ['CONTRACT']
};

export const SALARY_SCORES = { meets: 100, overlaps: 75, below: 30 };
