import type { EmploymentType, ExperienceLevel, JobStatus, WorkMode } from '#shared/types';
import type { Job } from './job.schema';

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
	REMOTE: 'Remote',
	HYBRID: 'Hybrid',
	ONSITE: 'On-site',
	UNKNOWN: 'Work mode unknown'
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
	FULL_TIME: 'Full-time',
	PART_TIME: 'Part-time',
	CONTRACT: 'Contract',
	FREELANCE: 'Freelance',
	INTERNSHIP: 'Internship',
	TEMPORARY: 'Temporary',
	UNKNOWN: 'Type unknown'
};

export const EXPERIENCE_LEVEL_LABELS: Record<ExperienceLevel, string> = {
	ENTRY_LEVEL: 'Entry level',
	JUNIOR: 'Junior',
	MID_LEVEL: 'Mid level',
	SENIOR: 'Senior',
	LEAD: 'Lead',
	EXECUTIVE: 'Executive',
	UNKNOWN: 'Level unknown'
};

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
	NEW: 'New',
	SAVED: 'Saved',
	INTERESTED: 'Interested',
	APPLIED: 'Applied',
	INTERVIEW: 'Interview',
	REJECTED: 'Rejected',
	NOT_INTERESTED: 'Not interested'
};

const PERIOD_SUFFIX = { HOUR: '/hour', DAY: '/day', MONTH: '/month', YEAR: '/year', UNKNOWN: '' };

export function formatLocation(location: Job['location']): string {
	if (location.isWorldwide) return 'Worldwide';
	const parts = [location.city, location.region, location.country].filter(Boolean);
	return parts.length > 0 ? parts.join(', ') : (location.raw ?? 'Location not specified');
}

/** "$90K – $120K/year"; `undefined` when the listing gives no salary. */
export function formatSalary(salary: Job['salary']): string | undefined {
	if (!salary || (salary.min === undefined && salary.max === undefined)) return undefined;
	let format: (value: number) => string;
	try {
		const formatter = new Intl.NumberFormat(undefined, {
			style: salary.currency ? 'currency' : 'decimal',
			currency: salary.currency,
			notation: 'compact',
			maximumFractionDigits: 1
		});
		format = (value) => formatter.format(value);
	} catch {
		// An unknown currency code: show the plain number with the code.
		format = (value) => `${value.toLocaleString()} ${salary.currency}`;
	}
	const range =
		salary.min !== undefined && salary.max !== undefined && salary.min !== salary.max
			? `${format(salary.min)} – ${format(salary.max)}`
			: format((salary.min ?? salary.max)!);
	return `${range}${PERIOD_SUFFIX[salary.period]}${salary.isEstimated ? ' (estimated)' : ''}`;
}

/** True once the source's closing date has passed. Expired jobs are kept, never deleted. */
export const isJobExpired = (job: Pick<Job, 'expiresAt'>, now = Date.now()) =>
	job.expiresAt !== undefined && Date.parse(job.expiresAt) <= now;

/** When the job was published, or when it was first collected if the source gave no date. */
export const getPublishedAt = (job: Pick<Job, 'postedAt' | 'firstCollectedAt'>) =>
	job.postedAt ?? job.firstCollectedAt;

export function formatRelativeDate(value: string, now = Date.now()): string {
	const days = Math.floor((now - Date.parse(value)) / 86_400_000);
	if (days <= 0) return 'Today';
	if (days === 1) return 'Yesterday';
	if (days < 30) return `${days} days ago`;
	return new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });
}
