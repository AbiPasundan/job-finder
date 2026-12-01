// Shared types and enums from DATA_MODEL.md §3. Value lists are exported next to
// their types so Zod schemas and UI option lists reuse one definition.

export interface BaseEntity {
	id: string;
	createdAt: string;
	updatedAt: string;
}

export const JOB_STATUSES = [
	'NEW',
	'SAVED',
	'INTERESTED',
	'APPLIED',
	'INTERVIEW',
	'REJECTED',
	'NOT_INTERESTED'
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const EMPLOYMENT_TYPES = [
	'FULL_TIME',
	'PART_TIME',
	'CONTRACT',
	'FREELANCE',
	'INTERNSHIP',
	'TEMPORARY',
	'UNKNOWN'
] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const WORK_MODES = ['REMOTE', 'HYBRID', 'ONSITE', 'UNKNOWN'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EXPERIENCE_LEVELS = [
	'ENTRY_LEVEL',
	'JUNIOR',
	'MID_LEVEL',
	'SENIOR',
	'LEAD',
	'EXECUTIVE',
	'UNKNOWN'
] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const SALARY_PERIODS = ['HOUR', 'DAY', 'MONTH', 'YEAR', 'UNKNOWN'] as const;
export type SalaryPeriod = (typeof SALARY_PERIODS)[number];

export const SOURCE_STATUSES = ['ACTIVE', 'PAUSED', 'UNAVAILABLE', 'ERROR'] as const;
export type SourceStatus = (typeof SOURCE_STATUSES)[number];

export const COLLECTION_STATUSES = [
	'RUNNING',
	'COMPLETED',
	'PARTIAL',
	'FAILED',
	'CANCELLED'
] as const;
export type CollectionStatus = (typeof COLLECTION_STATUSES)[number];

export const APPLICATION_STATUSES = [
	'APPLIED',
	'INTERVIEW',
	'REJECTED',
	'OFFER',
	'WITHDRAWN'
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface GeoLocation {
	city?: string;
	region?: string;
	country?: string;
}

export interface SalaryRange {
	min?: number;
	max?: number;
	currency?: string;
	period: SalaryPeriod;
}
