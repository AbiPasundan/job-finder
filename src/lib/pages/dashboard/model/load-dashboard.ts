import { applicationRepository, type ApplicationEvent } from '#entities/application';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { collectionRunRepository, type CollectionRun } from '#entities/collection-run';
import { jobRepository, type Job } from '#entities/job';
import { jobPreferenceRepository } from '#entities/job-preference';
import { jobSourceRepository, type JobSource } from '#entities/job-source';
import { matchResultRepository, type MatchResult } from '#entities/match-result';
import { selectRecommendations, type RecommendableJob } from '#features/calculate-job-match';

export const NEW_JOB_DAYS = 7;
const LIST_SIZE = 5;

export interface DashboardData {
	totalJobs: number;
	/** Jobs first collected in the last `NEW_JOB_DAYS` days. */
	newJobs: number;
	savedJobs: number;
	/** Applications not yet closed: applied, interview or offer. */
	activeApplications: number;
	interviews: number;
	hasProfile: boolean;
	recommendations: { job: Job; match: MatchResult }[];
	recommendationCount: number;
	recentJobs: Job[];
	recentActivity: { event: ApplicationEvent; job?: Job }[];
	sources: JobSource[];
	lastRun?: CollectionRun;
}

/**
 * Everything the dashboard shows, computed from stored data only (PRD §6.1: no fabricated
 * statistics). Jobs are streamed once; only counts and the few listed jobs are kept.
 */
export async function loadDashboard(now = Date.now()): Promise<DashboardData> {
	const newSince = now - NEW_JOB_DAYS * 86_400_000;
	let totalJobs = 0;
	let newJobs = 0;
	let savedJobs = 0;
	let recentJobs: Job[] = [];
	const statuses = new Map<string, RecommendableJob>();
	await jobRepository.each((job) => {
		totalJobs += 1;
		statuses.set(job.id, { status: job.status, expiresAt: job.expiresAt });
		if (Date.parse(job.firstCollectedAt) >= newSince) newJobs += 1;
		if (job.status === 'SAVED') savedJobs += 1;
		// Keep only the newest few while streaming.
		recentJobs = [...recentJobs, job]
			.sort((a, b) => b.firstCollectedAt.localeCompare(a.firstCollectedAt))
			.slice(0, LIST_SIZE);
	});

	const [applications, profile, preference, sources, [lastRun]] = await Promise.all([
		applicationRepository.getAll(),
		candidateProfileRepository.getActive(),
		jobPreferenceRepository.getActive(),
		jobSourceRepository.ensureDefaults(),
		collectionRunRepository.listRecent(1)
	]);

	const recommended = profile
		? selectRecommendations(
				await matchResultRepository.listByProfile(profile.id),
				statuses,
				preference
			)
		: [];
	const events = applications
		.flatMap((application) => application.events.map((event) => ({ event, application })))
		.sort((a, b) => b.event.date.localeCompare(a.event.date))
		.slice(0, LIST_SIZE);

	const topMatches = recommended.slice(0, LIST_SIZE);
	const jobs = new Map(
		(
			await jobRepository.getMany([
				...topMatches.map((match) => match.jobId),
				...events.map(({ application }) => application.jobId)
			])
		).map((job) => [job.id, job])
	);

	return {
		totalJobs,
		newJobs,
		savedJobs,
		activeApplications: applications.filter((a) =>
			['APPLIED', 'INTERVIEW', 'OFFER'].includes(a.status)
		).length,
		interviews: applications.filter((a) => a.status === 'INTERVIEW').length,
		hasProfile: Boolean(profile),
		recommendations: topMatches.flatMap((match) => {
			const job = jobs.get(match.jobId);
			return job ? [{ job, match }] : [];
		}),
		recommendationCount: recommended.length,
		recentJobs,
		recentActivity: events.map(({ event, application }) => ({
			event,
			job: jobs.get(application.jobId)
		})),
		sources,
		lastRun
	};
}
