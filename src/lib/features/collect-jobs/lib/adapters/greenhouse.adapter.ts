import { z } from 'zod';
import { SOURCE_CATALOG, type CompanyBoard } from '#entities/job-source';
import type { JobSourceAdapter } from '../../model/collection.types';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	mapWorkMode,
	normalizeText,
	parseLocation,
	toTimestamp
} from '../normalize';
import { collectCompanyBoards } from './company-boards';
import { readList } from './parse-json';

/** Fields read from one Greenhouse job, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	id: z.union([z.string(), z.number()]).transform(String),
	title: z.string(),
	absolute_url: z.string(),
	company_name: z.string().nullish(),
	location: z.object({ name: z.string().nullish() }).nullish(),
	content: z.string().nullish(),
	first_published: z.string().nullish(),
	updated_at: z.string().nullish(),
	departments: z.array(z.object({ name: z.string() })).nullish(),
	offices: z.array(z.object({ name: z.string() })).nullish()
});

/** Greenhouse sends the description as escaped HTML ("&lt;p&gt;"); this returns the HTML. */
function unescapeHtml(value: string): string {
	return new DOMParser().parseFromString(value, 'text/html').documentElement.textContent ?? '';
}

function mapListing(raw: Record<string, unknown>, company: CompanyBoard) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.title);
	const description = unescapeHtml(listing.content ?? '');
	const descriptionText = htmlToText(description);
	const location = listing.location?.name ?? undefined;
	const teams = (listing.departments ?? []).map((department) => department.name).join(', ');
	const { content: _content, ...rawData } = raw;
	return {
		externalId: listing.id,
		title,
		company: normalizeText(listing.company_name) || company.name,
		description,
		descriptionText,
		location: parseLocation(location),
		// Greenhouse has no work-mode field; only the location text can say "Remote" or "Hybrid".
		workMode: mapWorkMode(location),
		employmentType: 'UNKNOWN',
		experienceLevel: inferExperienceLevel(title),
		requirements: { skills: extractSkills(teams, title, descriptionText), qualifications: [] },
		applicationUrl: listing.absolute_url,
		sourceUrl: listing.absolute_url,
		postedAt: toTimestamp(listing.first_published ?? listing.updated_at),
		rawData
	};
}

/** Greenhouse Job Board API, one request per company (COLLECTION_STRATEGY.md §4.9). */
export const greenhouseAdapter: JobSourceAdapter = {
	sourceId: 'greenhouse',
	capabilities: SOURCE_CATALOG.greenhouse.capabilities,
	getStatus: async () => 'ACTIVE',
	collect: (options) =>
		collectCompanyBoards(
			{
				sourceId: 'greenhouse',
				name: 'Greenhouse',
				apiUrl: SOURCE_CATALOG.greenhouse.companyBoard!.apiUrl,
				readListings: (data) => readList(data, 'jobs', 'Greenhouse'),
				map: mapListing
			},
			options
		)
};
