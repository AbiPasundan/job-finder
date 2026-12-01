import { z } from 'zod';
import { SOURCE_CATALOG } from '#entities/job-source';
import type { EmploymentType } from '#shared/types';
import type { JobSourceAdapter } from '../../model/collection.types';
import { fetchText } from '../http';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	normalizeText,
	parseLocation,
	toTimestamp
} from '../normalize';
import { buildResult } from './build-result';
import { parseJson, readList } from './parse-json';

/** First page only: the API allows 50 requests and one page holds a few hundred jobs. */
export const ARBEITNOW_API_URL = 'https://www.arbeitnow.com/api/job-board-api';

/** Fields read from one listing, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	slug: z.string(),
	url: z.string(),
	title: z.string(),
	company_name: z.string(),
	description: z.string().optional(),
	remote: z.boolean().optional(),
	location: z.string().optional(),
	tags: z.array(z.string()).optional(),
	job_types: z.array(z.string()).optional(),
	created_at: z.number().optional()
});

/**
 * Job types arrive in English, German and French, e.g. "Indefinite contract (unbefristeter
 * arbeitsvertrag)". The shared mapper would read that as CONTRACT, so Arbeitnow has its own
 * list, highest priority first. Anything else stays UNKNOWN.
 */
const EMPLOYMENT: [RegExp, EmploymentType][] = [
	[/\bfull[\s-]?time\b|\bvollzeit\b/i, 'FULL_TIME'],
	[/\bpart[\s-]?time\b|\bteilzeit\b|\bminijob\b/i, 'PART_TIME'],
	[/\bintern(ship)?\b|\bpraktikum|\bstage\b/i, 'INTERNSHIP'],
	[/\bfreelancer?\b|\bfreiberufler\b|\bselbstst/i, 'FREELANCE'],
	// "\bbefristet" does not match inside "unbefristet" (permanent).
	[/\bfixed[\s-]?term\b|\bbefristet|\bcdd\b/i, 'TEMPORARY'],
	[/^contract$/i, 'CONTRACT']
];

export function mapArbeitnowEmployment(types: string[]): EmploymentType {
	const values = types.map((type) => normalizeText(type));
	return (
		EMPLOYMENT.find(([pattern]) => values.some((value) => pattern.test(value)))?.[1] ?? 'UNKNOWN'
	);
}

function mapListing(raw: Record<string, unknown>) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.title);
	const descriptionText = htmlToText(listing.description ?? '');
	const { description: _description, ...rawData } = raw;
	return {
		externalId: listing.slug,
		title,
		company: normalizeText(listing.company_name),
		description: listing.description ?? '',
		descriptionText,
		// The API gives a city, sometimes with a region or country; the country is never
		// inferred (TASKS.md D21).
		location: parseLocation(listing.location),
		// `remote: false` covers hybrid as well as on-site listings.
		workMode: listing.remote ? 'REMOTE' : 'UNKNOWN',
		employmentType: mapArbeitnowEmployment(listing.job_types ?? []),
		experienceLevel: inferExperienceLevel(title),
		requirements: {
			skills: extractSkills((listing.tags ?? []).join(', '), title, descriptionText),
			qualifications: []
		},
		applicationUrl: listing.url,
		sourceUrl: listing.url,
		postedAt: toTimestamp(listing.created_at),
		rawData
	};
}

/** Arbeitnow public JSON API (COLLECTION_STRATEGY.md §4.7). */
export const arbeitnowAdapter: JobSourceAdapter = {
	sourceId: 'arbeitnow',
	capabilities: SOURCE_CATALOG.arbeitnow.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		const body = await fetchText(ARBEITNOW_API_URL, 'Arbeitnow', { signal });
		return buildResult(
			'arbeitnow',
			readList(parseJson(body, 'Arbeitnow'), 'data', 'Arbeitnow'),
			mapListing
		);
	}
};
