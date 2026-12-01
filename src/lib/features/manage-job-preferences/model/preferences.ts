import { z } from 'zod';
import {
	jobPreferenceRepository,
	jobPreferenceSchema,
	type JobPreference
} from '#entities/job-preference';
import type { EntityInput } from '#shared/lib/database';
import { splitList } from '#shared/lib/text';
import type { EmploymentType, ExperienceLevel, SalaryPeriod, WorkMode } from '#shared/types';

/** Lowest match score recommended by default, the GOOD_MATCH threshold (MATCHING_RULES.md §10). */
// Excellent matches only by default (TASKS.md D35); the user can lower it.
export const DEFAULT_MINIMUM_MATCH_SCORE = 85;
const MAX_ENTRIES = 30;

/** The form: lists are comma-separated text and numbers are text until validated. */
export interface PreferenceDraft {
	targetRoles: string;
	targetCountries: string;
	preferredLocations: string;
	excludedCountries: string;
	excludedKeywords: string;
	workModes: WorkMode[];
	employmentTypes: EmploymentType[];
	experienceLevels: ExperienceLevel[];
	minSalary: string;
	salaryCurrency: string;
	salaryPeriod: SalaryPeriod;
	minimumMatchScore: string;
	includeUnknownInformation: boolean;
}

export type PreferenceErrors = Partial<Record<keyof PreferenceDraft, string>>;

export const DEFAULT_PREFERENCE_DRAFT: PreferenceDraft = {
	targetRoles: '',
	targetCountries: '',
	preferredLocations: '',
	excludedCountries: '',
	excludedKeywords: '',
	workModes: [],
	employmentTypes: [],
	experienceLevels: [],
	minSalary: '',
	salaryCurrency: 'USD',
	salaryPeriod: 'YEAR',
	minimumMatchScore: String(DEFAULT_MINIMUM_MATCH_SCORE),
	includeUnknownInformation: true
};

export function toPreferenceDraft(preference: JobPreference | undefined): PreferenceDraft {
	if (!preference) return { ...DEFAULT_PREFERENCE_DRAFT };
	return {
		targetRoles: preference.targetRoles.join(', '),
		targetCountries: preference.targetCountries.join(', '),
		preferredLocations: (preference.preferredLocations ?? []).join(', '),
		excludedCountries: preference.excludedCountries.join(', '),
		excludedKeywords: preference.excludedKeywords.join(', '),
		workModes: [...preference.workModes],
		employmentTypes: [...preference.employmentTypes],
		experienceLevels: [...preference.experienceLevels],
		minSalary: preference.salary?.min?.toString() ?? '',
		salaryCurrency: preference.salary?.currency ?? 'USD',
		salaryPeriod: preference.salary?.period ?? 'YEAR',
		minimumMatchScore: String(preference.minimumMatchScore),
		includeUnknownInformation: preference.includeUnknownInformation
	};
}

const list = z
	.array(z.string().max(100, 'Each entry can have at most 100 characters.'))
	.max(MAX_ENTRIES, `Use at most ${MAX_ENTRIES} entries.`);

const wholeNumber = (message: string) => z.number({ error: message }).int(message);

const draftSchema = z.object({
	targetRoles: list,
	targetCountries: list,
	preferredLocations: list,
	excludedCountries: list,
	excludedKeywords: list,
	minSalary: wholeNumber('Enter a whole number.')
		.min(0, 'Enter 0 or more.')
		.max(100_000_000, 'Enter a realistic amount.')
		.optional(),
	salaryCurrency: z.string().regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code, e.g. USD.'),
	minimumMatchScore: wholeNumber('Enter a whole number from 0 to 100.')
		.min(0, 'Enter a whole number from 0 to 100.')
		.max(100, 'Enter a whole number from 0 to 100.')
});

const toNumber = (text: string) => (text.trim() ? Number(text.trim()) : undefined);

type PreferenceInput = EntityInput<JobPreference>;

/**
 * Validates the form. Fields the form does not edit (required and preferred skills) are taken
 * from `existing` so saving never drops them.
 */
export function validatePreferences(
	draft: PreferenceDraft,
	existing?: JobPreference
): { ok: true; data: PreferenceInput } | { ok: false; errors: PreferenceErrors } {
	const parsed = draftSchema.safeParse({
		targetRoles: splitList(draft.targetRoles),
		targetCountries: splitList(draft.targetCountries),
		preferredLocations: splitList(draft.preferredLocations),
		excludedCountries: splitList(draft.excludedCountries),
		excludedKeywords: splitList(draft.excludedKeywords),
		minSalary: toNumber(draft.minSalary),
		salaryCurrency: draft.salaryCurrency.trim().toUpperCase(),
		minimumMatchScore: toNumber(draft.minimumMatchScore) ?? Number.NaN
	});
	if (!parsed.success) {
		const errors: PreferenceErrors = {};
		for (const issue of parsed.error.issues) {
			errors[issue.path[0] as keyof PreferenceDraft] ??= issue.message;
		}
		return { ok: false, errors };
	}
	const { minSalary, salaryCurrency, ...lists } = parsed.data;
	const data: PreferenceInput = {
		...lists,
		workModes: draft.workModes,
		employmentTypes: draft.employmentTypes,
		experienceLevels: draft.experienceLevels,
		requiredSkills: existing?.requiredSkills ?? [],
		preferredSkills: existing?.preferredSkills ?? [],
		salary:
			minSalary === undefined
				? undefined
				: { min: minSalary, currency: salaryCurrency, period: draft.salaryPeriod },
		includeUnknownInformation: draft.includeUnknownInformation
	};
	// Final check against the stored schema, so the form can never write an invalid record.
	const stored = jobPreferenceSchema
		.omit({ id: true, createdAt: true, updatedAt: true })
		.safeParse(data);
	return stored.success
		? { ok: true, data: stored.data }
		: { ok: false, errors: { minimumMatchScore: 'These preferences could not be validated.' } };
}

/** Creates the single preference record or updates it. Nothing is written when invalid. */
export async function savePreferences(
	draft: PreferenceDraft,
	existing?: JobPreference
): Promise<{ ok: true; preference: JobPreference } | { ok: false; errors: PreferenceErrors }> {
	const validated = validatePreferences(draft, existing);
	if (!validated.ok) return validated;
	const preference = existing
		? await jobPreferenceRepository.update(existing.id, validated.data)
		: await jobPreferenceRepository.create(validated.data);
	return { ok: true, preference };
}
