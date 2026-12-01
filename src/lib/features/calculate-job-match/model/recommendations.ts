import type { JobPreference } from '#entities/job-preference';
import type { MatchResult } from '#entities/match-result';
import type { JobStatus } from '#shared/types';

/** Lowest score recommended when the user has no preferences yet (GOOD_MATCH). */
export const DEFAULT_RECOMMENDATION_SCORE = 70;

/** Statuses that mean the user already decided against the job. */
const CLOSED_STATUSES: JobStatus[] = ['NOT_INTERESTED', 'REJECTED'];

/**
 * Best matches: scored results at or above the user's minimum score, sharing at least one skill
 * with the candidate, without hard-filter
 * exclusions or eligibility blockers, highest score first (MATCHING_RULES.md §9, §17). When the
 * user turns off unknown information, unknown eligibility and low confidence are left out too.
 * Results without a score are never presented as recommendations.
 */
export function selectRecommendations(
	results: MatchResult[],
	jobStatuses: ReadonlyMap<string, JobStatus>,
	preference?: Pick<JobPreference, 'minimumMatchScore' | 'includeUnknownInformation'>
): MatchResult[] {
	const minimum = preference?.minimumMatchScore ?? DEFAULT_RECOMMENDATION_SCORE;
	// Without unknown information, only results with known eligibility and enough data remain.
	const strict = preference?.includeUnknownInformation === false;
	return results
		.filter((result) => {
			const status = jobStatuses.get(result.jobId);
			return (
				result.score !== null &&
				result.score >= minimum &&
				// Location and employment type alone fit any remote job: require a shared skill.
				result.matchedSkills.length > 0 &&
				result.exclusionReasons.length === 0 &&
				result.eligibilityStatus !== 'NOT_ELIGIBLE' &&
				!(
					strict &&
					(result.eligibilityStatus === 'UNKNOWN' || result.confidence.level === 'LOW')
				) &&
				status !== undefined &&
				!CLOSED_STATUSES.includes(status)
			);
		})
		.sort((a, b) => b.score! - a.score! || a.jobId.localeCompare(b.jobId));
}
