import { applicationRepository, type Application } from '#entities/application';
import { jobRepository, type Job } from '#entities/job';
import { runInTransaction } from '#shared/lib/database';
import { AppError } from '#shared/lib/errors';
import { createId } from '#shared/lib/id';
import type { ApplicationStatus, JobStatus } from '#shared/types';

/** Job statuses the user sets directly, before an application exists. */
export const PRE_APPLICATION_STATUSES = ['NEW', 'SAVED', 'INTERESTED', 'NOT_INTERESTED'] as const;
export type PreApplicationStatus = (typeof PRE_APPLICATION_STATUSES)[number];

/** Job status that follows each application status (DATA_MODEL.md §4.8). */
export const JOB_STATUS_FOR_APPLICATION: Record<ApplicationStatus, JobStatus> = {
	APPLIED: 'APPLIED',
	INTERVIEW: 'INTERVIEW',
	REJECTED: 'REJECTED',
	OFFER: 'APPLIED',
	WITHDRAWN: 'SAVED'
};

const notFound = (what: string) =>
	new AppError('NOT_FOUND', `${what} not found`, { userMessage: `This ${what} no longer exists.` });

/**
 * Sets a job status the user controls directly. Once an application exists, the job status
 * follows the application instead, so it cannot be set here.
 */
export async function setJobStatus(job: Job, status: PreApplicationStatus): Promise<Job> {
	if (await applicationRepository.findByJob(job.id)) {
		throw new AppError('CONFLICT', `Job ${job.id} has an application`, {
			userMessage: 'This job has an application. Update the application status instead.'
		});
	}
	return jobRepository.update(job.id, { status });
}

export interface ApplicationInput {
	/** When the user applied, ISO 8601. */
	appliedAt: string;
	notes?: string;
	resumeId?: string;
}

/**
 * Records that the user applied, after they confirm it. Opening the job link never does this:
 * the app does not claim an application was sent (JOB_FINDER_APP_FLOW.md, Tahap 6A).
 */
export function recordApplication(job: Job, input: ApplicationInput): Promise<Application> {
	return runInTransaction('rw', ['applications', 'jobs'], async () => {
		if (await applicationRepository.findByJob(job.id)) {
			throw new AppError('CONFLICT', `Job ${job.id} already has an application`, {
				userMessage: 'An application for this job is already being tracked.'
			});
		}
		const application = await applicationRepository.create({
			jobId: job.id,
			status: 'APPLIED',
			appliedAt: input.appliedAt,
			resumeId: input.resumeId,
			notes: input.notes?.trim() || undefined,
			events: [{ id: createId(), type: 'APPLIED', date: input.appliedAt }]
		});
		await jobRepository.update(job.id, { status: 'APPLIED' });
		return application;
	});
}

/** Moves an application to another stage, records the event and keeps the job status in sync. */
export function updateApplicationStatus(
	applicationId: string,
	status: ApplicationStatus,
	change: { date: string; description?: string }
): Promise<Application> {
	return runInTransaction('rw', ['applications', 'jobs'], async () => {
		const application = await applicationRepository.getById(applicationId);
		if (!application) throw notFound('application');
		if (application.status === status) return application;
		const updated = await applicationRepository.update(applicationId, {
			status,
			events: [
				...application.events,
				{
					id: createId(),
					type: status,
					date: change.date,
					description: change.description?.trim() || undefined
				}
			]
		});
		await jobRepository.update(application.jobId, { status: JOB_STATUS_FOR_APPLICATION[status] });
		return updated;
	});
}

/** Saves the notes and application date; the history and status are left as they are. */
export function updateApplicationDetails(
	applicationId: string,
	details: { notes?: string; appliedAt?: string }
): Promise<Application> {
	return applicationRepository.update(applicationId, {
		notes: details.notes?.trim() || undefined,
		appliedAt: details.appliedAt
	});
}
