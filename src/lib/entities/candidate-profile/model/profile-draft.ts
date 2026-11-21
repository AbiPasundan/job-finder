import type {
	CandidateLanguage,
	CandidateProfile,
	CandidateSkill,
	Education,
	Project,
	WorkExperience
} from './candidate-profile.schema';

/** Profile content without the persistence fields; what forms edit and repositories create. */
export type CandidateProfileInput = Omit<CandidateProfile, 'id' | 'createdAt' | 'updatedAt'>;

/**
 * What CV parsing found. Every value is unverified and only fills a draft that the user reviews
 * before anything is saved.
 */
export interface ExtractedProfile {
	fullName?: string;
	email?: string;
	phone?: string;
	headline?: string;
	summary?: string;
	skills: CandidateSkill[];
	workExperiences: WorkExperience[];
	education: Education[];
	languages: CandidateLanguage[];
	links: string[];
	certifications: string[];
	projects: Project[];
}

export function createEmptyProfile(): CandidateProfileInput {
	return {
		fullName: '',
		location: {},
		education: [],
		skills: [],
		languages: [],
		workExperiences: [],
		targetRoles: [],
		targetCountries: [],
		preferredWorkModes: [],
		preferredEmploymentTypes: [],
		links: [],
		certifications: [],
		projects: []
	};
}

/** The editable part of a stored profile, with every list present. */
export function toProfileInput(profile: CandidateProfile): CandidateProfileInput {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	const { id, createdAt, updatedAt, ...input } = profile;
	return {
		...input,
		links: input.links ?? [],
		certifications: input.certifications ?? [],
		projects: input.projects ?? []
	};
}

const key = (...parts: (string | undefined)[]) =>
	parts.map((part) => (part ?? '').toLowerCase().trim()).join('|');

function appendNew<T>(existing: T[] = [], additions: T[], identify: (item: T) => string): T[] {
	const seen = new Set(existing.map(identify));
	const added = additions.filter((item) => {
		const id = identify(item);
		if (seen.has(id)) return false;
		seen.add(id);
		return true;
	});
	return [...existing, ...added];
}

const SCALAR_FIELDS = ['fullName', 'email', 'phone', 'headline', 'summary'] as const;

/**
 * Adds extracted CV data to a profile without overwriting anything the user already has:
 * text fields are filled only when empty and list entries are appended only when new.
 */
export function mergeExtractedProfile(
	profile: CandidateProfileInput,
	extracted: ExtractedProfile
): CandidateProfileInput {
	const merged: CandidateProfileInput = { ...profile };
	for (const field of SCALAR_FIELDS) {
		const value = extracted[field];
		if (value && !merged[field]?.trim()) merged[field] = value;
	}

	merged.skills = appendNew(profile.skills, extracted.skills, (skill) => skill.normalizedName);
	merged.workExperiences = appendNew(profile.workExperiences, extracted.workExperiences, (item) =>
		key(item.company, item.position)
	);
	merged.education = appendNew(profile.education, extracted.education, (item) =>
		key(item.institution, item.degree)
	);
	merged.languages = appendNew(profile.languages, extracted.languages, (item) => key(item.name));
	merged.links = appendNew(profile.links, extracted.links, (link) => key(link));
	merged.certifications = appendNew(profile.certifications, extracted.certifications, (item) =>
		key(item)
	);
	merged.projects = appendNew(profile.projects, extracted.projects, (item) => key(item.name));
	return merged;
}
