import type { CandidateProfile } from '#entities/candidate-profile';
import type { Job } from '#entities/job';
import type { JobPreference } from '#entities/job-preference';
import { normalizeSkill } from '#entities/skill';
import type { MatchingInput } from './rules';

const T = '2026-11-27T12:00:00.000Z';
export const NOW = Date.parse(T);

/** Test helper: a candidate with overridable fields. */
export function makeProfile(
	overrides: Partial<CandidateProfile> & { skillNames?: string[] } = {}
): CandidateProfile {
	const { skillNames = ['JavaScript', 'React', 'HTML', 'TypeScript'], ...rest } = overrides;
	return {
		id: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1b01',
		createdAt: T,
		updatedAt: T,
		fullName: 'Jane Doe',
		location: { country: 'Indonesia' },
		education: [],
		skills: skillNames.map((name) => ({ name, normalizedName: normalizeSkill(name) })),
		languages: [],
		workExperiences: [],
		targetRoles: [],
		targetCountries: [],
		preferredWorkModes: [],
		preferredEmploymentTypes: [],
		...rest
	};
}

/** Test helper: a remote worldwide job with overridable fields. */
export function makeJob(overrides: Partial<Job> = {}): Job {
	return {
		id: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1b02',
		createdAt: T,
		updatedAt: T,
		title: 'Frontend Developer',
		company: 'Acme',
		description: '',
		descriptionText: '',
		location: { raw: 'Worldwide', isWorldwide: true },
		workMode: 'REMOTE',
		employmentType: 'FULL_TIME',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: ['JavaScript', 'React', 'HTML', 'CSS'], qualifications: [] },
		applicationUrl: 'https://jobs.example.com/1',
		status: 'NEW',
		isActive: true,
		firstCollectedAt: T,
		lastCollectedAt: T,
		sourceIds: [],
		sourceRecordIds: [],
		deduplicationKey: 'acme|frontend developer|worldwide',
		...overrides
	};
}

export function makePreference(overrides: Partial<JobPreference> = {}): JobPreference {
	return {
		id: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1b03',
		createdAt: T,
		updatedAt: T,
		targetRoles: [],
		targetCountries: [],
		excludedCountries: [],
		workModes: [],
		employmentTypes: [],
		experienceLevels: [],
		requiredSkills: [],
		preferredSkills: [],
		excludedKeywords: [],
		minimumMatchScore: 0,
		includeUnknownInformation: true,
		...overrides
	};
}

export const input = (
	job: Partial<Job> = {},
	profile: Parameters<typeof makeProfile>[0] = {},
	preference?: Partial<JobPreference>
): MatchingInput => ({
	job: makeJob(job),
	profile: makeProfile(profile),
	preference: preference ? makePreference(preference) : undefined,
	now: NOW
});
