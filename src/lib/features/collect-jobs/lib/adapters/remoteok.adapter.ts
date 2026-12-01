import { z } from 'zod';
import { SOURCE_CATALOG } from '#entities/job-source';
import type { JobSourceAdapter } from '../../model/collection.types';
import { CollectionFailure, fetchText } from '../http';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	mapEmploymentType,
	normalizeText,
	parseLocation,
	toTimestamp
} from '../normalize';
import { buildResult } from './build-result';

export const REMOTE_OK_API_URL = 'https://remoteok.com/api';

/** Fields read from one listing, as verified against the live API on 2026-11-27. */
const listingSchema = z.object({
	id: z.union([z.string(), z.number()]).transform(String),
	position: z.string(),
	company: z.string(),
	url: z.string(),
	description: z.string().optional(),
	location: z.string().optional(),
	tags: z.array(z.string()).optional(),
	date: z.string().optional(),
	epoch: z.number().optional(),
	salary_min: z.number().optional(),
	salary_max: z.number().optional()
});
type Listing = z.infer<typeof listingSchema>;

function mapListing(raw: Record<string, unknown>) {
	const listing: Listing = listingSchema.parse(raw);
	const title = normalizeText(listing.position);
	const tags = (listing.tags ?? []).join(', ');
	const descriptionText = htmlToText(listing.description ?? '');
	const min = listing.salary_min || undefined;
	const max = listing.salary_max || undefined;
	// The description is stored on the job; keeping it twice would double the record size.
	const { description: _description, ...rawData } = raw;
	return {
		externalId: listing.id,
		title,
		company: normalizeText(listing.company),
		description: listing.description ?? '',
		descriptionText,
		location: parseLocation(listing.location),
		workMode: 'REMOTE',
		employmentType: mapEmploymentType(tags),
		experienceLevel: inferExperienceLevel(title),
		// Remote OK publishes yearly salaries in US dollars; 0 means "not given".
		salary:
			min || max ? { min, max, currency: 'USD', period: 'YEAR', isEstimated: false } : undefined,
		requirements: { skills: extractSkills(tags, title, descriptionText), qualifications: [] },
		// Remote OK's terms require linking back to its listing page.
		applicationUrl: listing.url,
		sourceUrl: listing.url,
		postedAt: toTimestamp(listing.date) ?? toTimestamp(listing.epoch),
		rawData
	};
}

/** Remote OK public JSON API (COLLECTION_STRATEGY.md §4.1). The first array item is a legal notice. */
export const remoteOkAdapter: JobSourceAdapter = {
	sourceId: 'remoteok',
	capabilities: SOURCE_CATALOG.remoteok.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		const body = await fetchText(REMOTE_OK_API_URL, 'Remote OK', { signal });
		let data: unknown;
		try {
			data = JSON.parse(body);
		} catch (error) {
			throw new CollectionFailure('INVALID_RESPONSE', 'Remote OK returned data that is not JSON.', {
				recoverable: true,
				cause: error
			});
		}
		if (!Array.isArray(data)) {
			throw new CollectionFailure('INVALID_RESPONSE', 'Remote OK returned an unexpected format.', {
				recoverable: true
			});
		}
		const listings = data.filter(
			(item): item is Record<string, unknown> =>
				typeof item === 'object' && item !== null && 'id' in item
		);
		return buildResult('remoteok', listings, mapListing);
	}
};
