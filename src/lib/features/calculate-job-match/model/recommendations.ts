import { isJobExpired, type Job } from '#entities/job';
import type { JobPreference } from '#entities/job-preference';
import type { MatchResult } from '#entities/match-result';
import { isSoftSkill } from '#entities/skill';
import type { JobStatus } from '#shared/types';

/** What recommendations need to know about each stored job. */
export type RecommendableJob = Pick<Job, 'status' | 'expiresAt'>;

/** Lowest score recommended when the user has no preferences yet (EXCELLENT_MATCH, D35). */
export const DEFAULT_RECOMMENDATION_SCORE = 85;

/** Statuses that mean the user already decided against the job. */
const CLOSED_STATUSES: JobStatus[] = ['NOT_INTERESTED', 'REJECTED'];

/**
 * Best matches: scored results at or above the user's minimum score, sharing at least one
 * non-soft skill with the candidate, without hard-filter exclusions or eligibility blockers, highest score
 * first (MATCHING_RULES.md §9, §17). When the
 * user turns off unknown information, unknown eligibility and low confidence are left out too.
 * Expired jobs and jobs missing from `jobs` (deleted) are never recommended.
 * Results without a score are never presented as recommendations.
 */
export function selectRecommendations(
	results: MatchResult[],
	jobs: ReadonlyMap<string, RecommendableJob>,
	preference?: Pick<JobPreference, 'minimumMatchScore' | 'includeUnknownInformation'>,
	now = Date.now()
): MatchResult[] {
	const minimum = preference?.minimumMatchScore ?? DEFAULT_RECOMMENDATION_SCORE;
	// Without unknown information, only results with known eligibility and enough data remain.
	const strict = preference?.includeUnknownInformation === false;
	return results
		.filter((result) => {
			const job = jobs.get(result.jobId);
			return (
				result.score !== null &&
				result.score >= minimum &&
				// Location and employment type alone fit any remote job: require a shared skill, and a
				// soft skill such as Communication does not count because every profession lists it.
				result.matchedSkills.some((skill) => !isSoftSkill(skill)) &&
				result.exclusionReasons.length === 0 &&
				result.eligibilityStatus !== 'NOT_ELIGIBLE' &&
				!(
					strict &&
					(result.eligibilityStatus === 'UNKNOWN' || result.confidence.level === 'LOW')
				) &&
				job !== undefined &&
				!CLOSED_STATUSES.includes(job.status) &&
				!isJobExpired(job, now)
			);
		})
		.sort((a, b) => b.score! - a.score! || a.jobId.localeCompare(b.jobId));
}
