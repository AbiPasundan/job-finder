import { z } from 'zod';
import {
	jobSourceRepository,
	SOURCE_CATALOG,
	type JobSource,
	type SourceConfiguration
} from '#entities/job-source';
import { AppError } from '#shared/lib/errors';

export const MAX_TERMS = 20;
export const MAX_RESULTS_LIMIT = 500;

/** The configuration form: lists are comma-separated text, the limit is blank or a number. */
export interface SourceConfigurationDraft {
	searchKeywords: string;
	locations: string;
	maxResults: string;
}

export type SourceConfigurationErrors = Partial<Record<keyof SourceConfigurationDraft, string>>;

const termsSchema = z
	.array(z.string().max(100, 'Each entry can have at most 100 characters.'))
	.max(MAX_TERMS, `Use at most ${MAX_TERMS} entries.`);

const configurationSchema = z.object({
	searchKeywords: termsSchema,
	locations: termsSchema,
	maxResults: z
		.number({ error: 'Enter a whole number.' })
		.int('Enter a whole number.')
		.min(1, 'Enter at least 1.')
		.max(MAX_RESULTS_LIMIT, `Enter at most ${MAX_RESULTS_LIMIT}.`)
		.optional()
});

/** Splits on commas, trims, drops blanks and case-insensitive duplicates. */
function splitTerms(text: string): string[] {
	const seen = new Set<string>();
	return text
		.split(',')
		.map((term) => term.trim())
		.filter((term) => {
			const key = term.toLowerCase();
			if (!term || seen.has(key)) return false;
			seen.add(key);
			return true;
		});
}

export function toConfigurationDraft(configuration: SourceConfiguration): SourceConfigurationDraft {
	return {
		searchKeywords: configuration.searchKeywords.join(', '),
		locations: configuration.locations.join(', '),
		maxResults: configuration.maxResults?.toString() ?? ''
	};
}

export function validateSourceConfiguration(
	draft: SourceConfigurationDraft
): { ok: true; data: SourceConfiguration } | { ok: false; errors: SourceConfigurationErrors } {
	const limit = draft.maxResults.trim();
	const result = configurationSchema.safeParse({
		searchKeywords: splitTerms(draft.searchKeywords),
		locations: splitTerms(draft.locations),
		maxResults: limit ? Number(limit) : undefined
	});
	if (result.success) return { ok: true, data: result.data };

	const errors: SourceConfigurationErrors = {};
	for (const issue of result.error.issues) {
		const field = issue.path[0] as keyof SourceConfigurationDraft;
		errors[field] ??= issue.message;
	}
	return { ok: false, errors };
}

function assertSupported(source: JobSource): void {
	if (!SOURCE_CATALOG[source.slug].isSupported) {
		throw new AppError('SOURCE_UNAVAILABLE', `"${source.slug}" has no permitted integration`, {
			userMessage: `${source.name} cannot be used for automatic collection.`
		});
	}
}

/** Every source configuration, creating the defaults on first use. */
export function loadSources(): Promise<JobSource[]> {
	return jobSourceRepository.ensureDefaults();
}

/**
 * Turns a source on (ACTIVE) or off (PAUSED). Restricted sources can never be enabled; turning
 * one off is always allowed.
 */
export async function setSourceEnabled(source: JobSource, isEnabled: boolean): Promise<JobSource> {
	if (isEnabled) assertSupported(source);
	return jobSourceRepository.update(source.id, {
		isEnabled,
		status: !SOURCE_CATALOG[source.slug].isSupported
			? 'UNAVAILABLE'
			: isEnabled
				? 'ACTIVE'
				: 'PAUSED'
	});
}

export async function saveSourceConfiguration(
	source: JobSource,
	draft: SourceConfigurationDraft
): Promise<{ ok: true; source: JobSource } | { ok: false; errors: SourceConfigurationErrors }> {
	assertSupported(source);
	const validated = validateSourceConfiguration(draft);
	if (!validated.ok) return validated;
	const saved = await jobSourceRepository.update(source.id, { configuration: validated.data });
	return { ok: true, source: saved };
}
