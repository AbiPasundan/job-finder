import type { JobPreference } from '#entities/job-preference';
import type { MatchResult } from '#entities/match-result';
import type { JobStatus } from '#shared/types';

/** Lowest score recommended when the user set no minimum in their preferences (GOOD_MATCH). */
export const DEFAULT_RECOMMENDATION_SCORE = 70;

/** Statuses that mean the user already decided against the job. */
const CLOSED_STATUSES: JobStatus[] = ['NOT_INTERESTED', 'REJECTED'];

/**
 * Best matches: scored results at or above the user's minimum score, without hard-filter
 * exclusions or eligibility blockers, highest score first (MATCHING_RULES.md §9, §17).
 * Results without a score are never presented as recommendations.
 */
export function selectRecommendations(
	results: MatchResult[],
	jobStatuses: ReadonlyMap<string, JobStatus>,
	preference?: Pick<JobPreference, 'minimumMatchScore'>
): MatchResult[] {
	const minimum = preference?.minimumMatchScore || DEFAULT_RECOMMENDATION_SCORE;
	return results
		.filter((result) => {
			const status = jobStatuses.get(result.jobId);
			return (
				result.score !== null &&
				result.score >= minimum &&
				result.exclusionReasons.length === 0 &&
				result.eligibilityStatus !== 'NOT_ELIGIBLE' &&
				status !== undefined &&
				!CLOSED_STATUSES.includes(status)
			);
		})
		.sort((a, b) => b.score! - a.score! || a.jobId.localeCompare(b.jobId));
}
