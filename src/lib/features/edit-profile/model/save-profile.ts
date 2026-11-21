import {
	candidateProfileRepository,
	candidateProfileSchema,
	type CandidateProfile,
	type CandidateProfileInput
} from '#entities/candidate-profile';
import { resumeRepository } from '#entities/resume';
import { normalizeSkill } from '#entities/skill';

const profileInputSchema = candidateProfileSchema.omit({
	id: true,
	createdAt: true,
	updatedAt: true
});

/** Field path (e.g. `workExperiences.0.company`) → message. */
export type ProfileErrors = Record<string, string>;

export type SaveProfileResult =
	{ ok: true; profile: CandidateProfile } | { ok: false; errors: ProfileErrors };

/** Trims text and turns blank strings into `undefined`, so optional form fields stay unset. */
function clean(value: unknown): unknown {
	if (typeof value === 'string') return value.trim() || undefined;
	if (Array.isArray(value)) return value.map(clean);
	if (value !== null && typeof value === 'object' && !(value instanceof Blob)) {
		return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clean(item)]));
	}
	return value;
}

function messageFor(code: string, message: string): string {
	return code === 'invalid_type' ? 'This field is required.' : message;
}

/** Validates a form draft and prepares it for storage; skills get their comparison key here. */
export function validateProfile(draft: CandidateProfileInput) {
	const cleaned = clean(draft) as CandidateProfileInput;
	const prepared = {
		...cleaned,
		skills: (cleaned.skills ?? [])
			.filter((skill) => skill.name)
			.map((skill) => ({ ...skill, normalizedName: normalizeSkill(skill.name) })),
		links: cleaned.links?.filter(Boolean),
		certifications: cleaned.certifications?.filter(Boolean)
	};
	const result = profileInputSchema.safeParse(prepared);
	if (result.success) return { ok: true as const, data: result.data };

	const errors: ProfileErrors = {};
	for (const issue of result.error.issues) {
		const path = issue.path.join('.');
		errors[path] ??= messageFor(issue.code, issue.message);
	}
	return { ok: false as const, errors };
}

/**
 * Creates the single candidate profile or updates it. A new profile is linked to the active CV.
 * Nothing is written when validation fails.
 */
export async function saveProfile(
	draft: CandidateProfileInput,
	existingId: string | undefined
): Promise<SaveProfileResult> {
	const validated = validateProfile(draft);
	if (!validated.ok) return validated;

	if (existingId) {
		const profile = await candidateProfileRepository.update(existingId, validated.data);
		return { ok: true, profile };
	}
	const activeResumeId =
		validated.data.activeResumeId ?? (await resumeRepository.getActiveResume())?.id;
	const profile = await candidateProfileRepository.create({ ...validated.data, activeResumeId });
	return { ok: true, profile };
}
