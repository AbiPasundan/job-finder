import { applicationRepository, type Application } from '#entities/application';
import { jobRepository, type Job } from '#entities/job';
import type { ApplicationStatus, EmploymentType } from '#shared/types';

export interface ApplicationRow {
	application: Application;
	/** Missing only if the job record was lost; the application is still shown. */
	job?: Job;
}

export const APPLICATION_SORTS = ['updated', 'appliedNewest', 'appliedOldest', 'company'] as const;
export type ApplicationSort = (typeof APPLICATION_SORTS)[number];

export interface ApplicationQuery {
	q: string;
	status: ApplicationStatus | '';
	/** Applied within this many days; 0 means any time. */
	appliedWithinDays: number;
	employmentType: EmploymentType | '';
	sort: ApplicationSort;
}

export const DEFAULT_APPLICATION_QUERY: ApplicationQuery = {
	q: '',
	status: '',
	appliedWithinDays: 0,
	employmentType: '',
	sort: 'updated'
};

const appliedTime = (row: ApplicationRow) =>
	Date.parse(row.application.appliedAt ?? row.application.createdAt);

/** Filters and sorts the tracked applications. */
export function queryApplications(
	rows: ApplicationRow[],
	query: ApplicationQuery,
	now = Date.now()
): ApplicationRow[] {
	const term = query.q.trim().toLowerCase();
	const filtered = rows.filter(({ application, job }) => {
		if (term && ![job?.title, job?.company].some((text) => text?.toLowerCase().includes(term))) {
			return false;
		}
		if (query.status && application.status !== query.status) return false;
		if (query.employmentType && job?.employmentType !== query.employmentType) return false;
		if (query.appliedWithinDays > 0) {
			const age = now - appliedTime({ application, job });
			if (age > query.appliedWithinDays * 86_400_000) return false;
		}
		return true;
	});
	const byUpdated = (a: ApplicationRow, b: ApplicationRow) =>
		b.application.updatedAt.localeCompare(a.application.updatedAt);
	const compare: Record<ApplicationSort, (a: ApplicationRow, b: ApplicationRow) => number> = {
		updated: byUpdated,
		appliedNewest: (a, b) => appliedTime(b) - appliedTime(a) || byUpdated(a, b),
		appliedOldest: (a, b) => appliedTime(a) - appliedTime(b) || byUpdated(a, b),
		company: (a, b) => (a.job?.company ?? '').localeCompare(b.job?.company ?? '') || byUpdated(a, b)
	};
	return filtered.sort(compare[query.sort]);
}

/** Counts per status, for the overview cards and the pipeline. */
export function countApplications(rows: ApplicationRow[]): Record<ApplicationStatus, number> {
	const counts: Record<ApplicationStatus, number> = {
		APPLIED: 0,
		INTERVIEW: 0,
		OFFER: 0,
		REJECTED: 0,
		WITHDRAWN: 0
	};
	for (const { application } of rows) counts[application.status] += 1;
	return counts;
}

/** Every tracked application with its job, loaded in two queries. */
export async function loadApplicationRows(): Promise<ApplicationRow[]> {
	const applications = await applicationRepository.getAll();
	const jobs = new Map(
		(await jobRepository.getMany(applications.map((a) => a.jobId))).map((job) => [job.id, job])
	);
	return applications.map((application) => ({ application, job: jobs.get(application.jobId) }));
}
