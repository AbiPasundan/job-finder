import { z } from 'zod';
import { SOURCE_CATALOG } from '#entities/job-source';
import type { SalaryPeriod } from '#shared/types';
import type { JobSourceAdapter } from '../../model/collection.types';
import { fetchText } from '../http';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	mapEmploymentType,
	normalizeText,
	toTimestamp
} from '../normalize';
import { buildResult } from './build-result';
import { parseJson, readList } from './parse-json';

/**
 * Same-origin relay (netlify/functions/job-feed.ts): Himalayas sends no CORS header, so the
 * browser cannot call it directly (TASKS.md D22).
 */
export const HIMALAYAS_RELAY_URL = '/api/feeds/himalayas';

/** Fields read from one listing, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	guid: z.string(),
	applicationLink: z.string(),
	title: z.string(),
	companyName: z.string(),
	description: z.string().nullish(),
	employmentType: z.string().nullish(),
	seniority: z.array(z.string()).nullish(),
	locationRestrictions: z.array(z.string()).nullish(),
	categories: z.array(z.string()).nullish(),
	minSalary: z.number().nullish(),
	maxSalary: z.number().nullish(),
	currency: z.string().nullish(),
	salaryPeriod: z.string().nullish(),
	pubDate: z.number().nullish(),
	expiryDate: z.number().nullish()
});
type Listing = z.infer<typeof listingSchema>;

const PERIODS: Record<string, SalaryPeriod> = {
	hourly: 'HOUR',
	daily: 'DAY',
	monthly: 'MONTH',
	annual: 'YEAR',
	yearly: 'YEAR'
};

function mapSalary({ minSalary, maxSalary, currency, salaryPeriod }: Listing) {
	const min = minSalary || undefined;
	const max = maxSalary || undefined;
	if (!min && !max) return undefined;
	if (min && max && min > max) return undefined;
	return {
		min,
		max,
		currency: currency || undefined,
		period: PERIODS[salaryPeriod?.toLowerCase() ?? ''] ?? 'UNKNOWN',
		isEstimated: false
	};
}

/** No restriction means open worldwide; a single country is the source's own statement. */
function mapLocation(countries: string[]) {
	const names = countries.map((country) => normalizeText(country)).filter(Boolean);
	if (names.length === 0) return { raw: 'Worldwide', isWorldwide: true };
	return names.length === 1
		? { raw: names[0], country: names[0], isWorldwide: false }
		: { raw: names.join(', '), isWorldwide: false };
}

function mapListing(raw: Record<string, unknown>) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.title);
	const descriptionText = htmlToText(listing.description ?? '');
	const level = inferExperienceLevel((listing.seniority ?? []).join(', '));
	const categories = (listing.categories ?? []).join(', ').replaceAll('-', ' ');
	const { description: _description, excerpt: _excerpt, ...rawData } = raw;
	return {
		externalId: listing.guid,
		title,
		company: normalizeText(listing.companyName),
		description: listing.description ?? '',
		descriptionText,
		location: mapLocation(listing.locationRestrictions ?? []),
		workMode: 'REMOTE',
		employmentType: mapEmploymentType(listing.employmentType ?? undefined),
		experienceLevel: level === 'UNKNOWN' ? inferExperienceLevel(title) : level,
		salary: mapSalary(listing),
		requirements: { skills: extractSkills(categories, title, descriptionText), qualifications: [] },
		// Himalayas' terms: every Apply action uses `applicationLink`, unchanged.
		applicationUrl: listing.applicationLink,
		// The job's page on Himalayas, shown as "View original listing" (attribution).
		sourceUrl: listing.guid,
		postedAt: toTimestamp(listing.pubDate),
		expiresAt: toTimestamp(listing.expiryDate),
		rawData
	};
}

/** Himalayas public jobs API through the job feed relay (COLLECTION_STRATEGY.md §4.8). */
export const himalayasAdapter: JobSourceAdapter = {
	sourceId: 'himalayas',
	capabilities: SOURCE_CATALOG.himalayas.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		const body = await fetchText(HIMALAYAS_RELAY_URL, 'Himalayas', { signal });
		return buildResult(
			'himalayas',
			readList(parseJson(body, 'Himalayas'), 'jobs', 'Himalayas'),
			mapListing
		);
	}
};
