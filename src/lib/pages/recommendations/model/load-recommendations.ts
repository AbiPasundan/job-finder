import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository, type Job } from '#entities/job';
import { jobPreferenceRepository } from '#entities/job-preference';
import { matchResultRepository, type MatchResult } from '#entities/match-result';
import {
	DEFAULT_RECOMMENDATION_SCORE,
	selectRecommendations,
	type RecommendableJob
} from '#features/calculate-job-match';

export interface RecommendationsData {
	hasProfile: boolean;
	totalJobs: number;
	/** Match results with a score, before recommendation filtering. */
	scoredCount: number;
	minimumScore: number;
	recommendations: { job: Job; match: MatchResult }[];
}

/** All recommended jobs, best match first (MATCHING_RULES.md §9, §17). */
export async function loadRecommendations(): Promise<RecommendationsData> {
	const statuses = new Map<string, RecommendableJob>();
	await jobRepository.each((job) => {
		statuses.set(job.id, { status: job.status, expiresAt: job.expiresAt });
	});
	const [profile, preference] = await Promise.all([
		candidateProfileRepository.getActive(),
		jobPreferenceRepository.getActive()
	]);
	const results = profile ? await matchResultRepository.listByProfile(profile.id) : [];
	const recommended = selectRecommendations(results, statuses, preference);
	const jobs = new Map(
		(await jobRepository.getMany(recommended.map((match) => match.jobId))).map((job) => [
			job.id,
			job
		])
	);

	return {
		hasProfile: Boolean(profile),
		totalJobs: statuses.size,
		scoredCount: results.filter((result) => result.score !== null).length,
		minimumScore: preference?.minimumMatchScore ?? DEFAULT_RECOMMENDATION_SCORE,
		recommendations: recommended.flatMap((match) => {
			const job = jobs.get(match.jobId);
			return job ? [{ job, match }] : [];
		})
	};
}
