import {
	MATCH_CATEGORIES,
	type MatchCategory,
	type MatchResult,
	type MatchRecommendation
} from '#entities/match-result';
import { hashContent } from '#shared/lib/hash';
import {
	CATEGORY_WEIGHTS,
	CONFIDENCE_THRESHOLDS,
	MATCHING_VERSION,
	RECOMMENDATION_THRESHOLDS
} from './matching-config';
import {
	evaluateEmploymentType,
	evaluateExperience,
	evaluateLocation,
	evaluateSalary,
	evaluateSkills,
	getExclusionReasons,
	getRoleReason,
	type CategoryEvaluation,
	type MatchingInput
} from './rules';

export type MatchOutcome = Omit<MatchResult, 'id' | 'createdAt' | 'updatedAt'>;

export function classifyMatch(score: number): MatchRecommendation {
	return RECOMMENDATION_THRESHOLDS.find(([minimum]) => score >= minimum)![1];
}

/**
 * Weighted average of the evaluated categories; unknown categories are left out and the
 * remaining weights renormalized (MATCHING_RULES.md §3.3–3.4). `null` when nothing was evaluated.
 */
export function weightedScore(scores: Record<MatchCategory, number | null>): number | null {
	let total = 0;
	let weight = 0;
	for (const category of MATCH_CATEGORIES) {
		const score = scores[category];
		if (score === null) continue;
		total += score * CATEGORY_WEIGHTS[category];
		weight += CATEGORY_WEIGHTS[category];
	}
	if (weight === 0) return null;
	return Math.min(100, Math.max(0, Math.round(total / weight)));
}

/** Share of the total weight that could be evaluated (§11.1). */
export function calculateConfidence(scores: Record<MatchCategory, number | null>) {
	const evaluatedCategories = MATCH_CATEGORIES.filter((category) => scores[category] !== null);
	const unknownCategories = MATCH_CATEGORIES.filter((category) => scores[category] === null);
	const evaluated = evaluatedCategories.reduce((sum, c) => sum + CATEGORY_WEIGHTS[c], 0);
	const total = MATCH_CATEGORIES.reduce((sum, c) => sum + CATEGORY_WEIGHTS[c], 0);
	const score = Math.round((evaluated / total) * 100);
	const level = CONFIDENCE_THRESHOLDS.find(([minimum]) => score >= minimum)![1];
	return { score, level, evaluatedCategories, unknownCategories };
}

/** Fingerprint of everything a result depends on, to skip unnecessary recalculations. */
export function matchInputHash({ job, profile, preference }: MatchingInput): string {
	const {
		id: _id,
		createdAt: _c,
		updatedAt: _u,
		lastCollectedAt: _l,
		status: _s,
		...jobFields
	} = job;
	return hashContent([
		MATCHING_VERSION,
		jobFields,
		profile.updatedAt,
		preference?.updatedAt ?? null
	]);
}

/** Runs every rule for one job and profile. Deterministic: the same input gives the same result. */
export function calculateMatch(input: MatchingInput): MatchOutcome {
	const skills = evaluateSkills(input.profile, input.job.requirements.skills);
	const location = evaluateLocation(input);
	const categories: Record<MatchCategory, CategoryEvaluation> = {
		skills,
		experience: evaluateExperience(input),
		location,
		employmentType: evaluateEmploymentType(input),
		salary: evaluateSalary(input)
	};
	const categoryScores = Object.fromEntries(
		MATCH_CATEGORIES.map((category) => [
			category,
			categories[category].score === null ? null : Math.round(categories[category].score!)
		])
	) as Record<MatchCategory, number | null>;
	const score = weightedScore(categoryScores);
	const all = MATCH_CATEGORIES.map((category) => categories[category]);
	const warnings = all.flatMap((category) => category.warnings);
	if (score === null) warnings.unshift('Not enough information to calculate a match score.');

	return {
		jobId: input.job.id,
		profileId: input.profile.id,
		score,
		categoryScores,
		confidence: calculateConfidence(categoryScores),
		recommendation: score === null ? null : classifyMatch(score),
		eligibilityStatus: location.eligibility,
		exclusionReasons: getExclusionReasons(input, location.eligibility),
		matchedSkills: skills.matchedSkills,
		missingSkills: skills.missingSkills,
		positiveReasons: [...getRoleReason(input), ...all.flatMap((category) => category.positive)],
		negativeReasons: all.flatMap((category) => category.negative),
		warnings,
		matchingVersion: MATCHING_VERSION,
		inputHash: matchInputHash(input),
		profileUpdatedAt: input.profile.updatedAt,
		calculatedAt: new Date(input.now).toISOString()
	};
}
