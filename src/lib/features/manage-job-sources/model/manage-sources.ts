import { z } from 'zod';
import {
	companyBoardSchema,
	jobSourceRepository,
	MAX_COMPANIES,
	SOURCE_CATALOG,
	type CompanyBoard,
	type JobSource,
	type SourceConfiguration
} from '#entities/job-source';
import { AppError } from '#shared/lib/errors';
import { splitList } from '#shared/lib/text';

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
		searchKeywords: splitList(draft.searchKeywords),
		locations: splitList(draft.locations),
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
	if (
		isEnabled &&
		SOURCE_CATALOG[source.slug].companyBoard &&
		!source.configuration.companies?.length
	) {
		throw new AppError('VALIDATION_ERROR', `"${source.slug}" has no companies`, {
			userMessage: `Add at least one company before turning on ${source.name}.`
		});
	}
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
	// The company list is edited separately and must survive a settings save.
	const saved = await jobSourceRepository.update(source.id, {
		configuration: { ...validated.data, companies: source.configuration.companies }
	});
	return { ok: true, source: saved };
}

export type CompanyErrors = Partial<Record<keyof CompanyBoard, string>> & { form?: string };

/**
 * Checks that the board exists with one request to the provider's public API, so a typo is caught
 * now instead of failing every collection.
 */
async function verifyBoard(source: JobSource, token: string): Promise<string | undefined> {
	const board = SOURCE_CATALOG[source.slug].companyBoard!;
	let response: Response;
	try {
		response = await fetch(board.apiUrl(token), {
			credentials: 'omit',
			signal: AbortSignal.timeout(20_000)
		});
	} catch (error) {
		console.error('[manage-job-sources] Board check failed', error);
		return `${source.name} could not be reached. Check your connection and try again.`;
	}
	if (response.status === 404) return `${source.name} has no public job board named "${token}".`;
	if (!response.ok) return `${source.name} answered with HTTP ${response.status}. Try again later.`;
	return undefined;
}

/** Adds a company to a company-board source after validating it and checking the board exists. */
export async function addCompany(
	source: JobSource,
	draft: { token: string; name: string }
): Promise<{ ok: true; source: JobSource } | { ok: false; errors: CompanyErrors }> {
	assertSupported(source);
	const parsed = companyBoardSchema.safeParse(draft);
	if (!parsed.success) {
		const errors: CompanyErrors = {};
		for (const issue of parsed.error.issues)
			errors[issue.path[0] as keyof CompanyBoard] ??= issue.message;
		return { ok: false, errors };
	}
	const companies = source.configuration.companies ?? [];
	if (companies.length >= MAX_COMPANIES) {
		return {
			ok: false,
			errors: { form: `${source.name} can collect from at most ${MAX_COMPANIES} companies.` }
		};
	}
	const token = parsed.data.token;
	if (companies.some((company) => company.token.toLowerCase() === token.toLowerCase())) {
		return { ok: false, errors: { token: 'This company is already in the list.' } };
	}
	const problem = await verifyBoard(source, token);
	if (problem) return { ok: false, errors: { token: problem } };
	const saved = await jobSourceRepository.update(source.id, {
		configuration: { ...source.configuration, companies: [...companies, parsed.data] }
	});
	return { ok: true, source: saved };
}

/** Removes a company; jobs already collected from it are kept (data-integrity rule). */
export function removeCompany(source: JobSource, token: string): Promise<JobSource> {
	return jobSourceRepository.update(source.id, {
		configuration: {
			...source.configuration,
			companies: (source.configuration.companies ?? []).filter((company) => company.token !== token)
		}
	});
}
