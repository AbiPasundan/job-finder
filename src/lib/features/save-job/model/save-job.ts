import { jobRepository, type Job } from '#entities/job';
import type { JobStatus } from '#shared/types';

/**
 * Statuses the save toggle may change. Later application stages (applied, interview, …) are
 * the user's tracking record and are never reset by saving or unsaving.
 */
const TOGGLEABLE: JobStatus[] = ['NEW', 'SAVED', 'NOT_INTERESTED'];

export const canToggleSaved = (job: Pick<Job, 'status'>) => TOGGLEABLE.includes(job.status);

/** Saves a job, or unsaves a saved one back to NEW. The job itself is never deleted. */
export async function toggleSaved(job: Job): Promise<Job> {
	if (!canToggleSaved(job)) return job;
	return jobRepository.update(job.id, { status: job.status === 'SAVED' ? 'NEW' : 'SAVED' });
}
