import { z } from 'zod';
import { SOURCE_CATALOG, type CompanyBoard } from '#entities/job-source';
import type { SalaryPeriod } from '#shared/types';
import type { JobSourceAdapter } from '../../model/collection.types';
import { CollectionFailure } from '../http';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	mapEmploymentType,
	mapWorkMode,
	normalizeText,
	parseLocation
} from '../normalize';
import { collectCompanyBoards } from './company-boards';

/** Fields read from one Lever posting, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	id: z.string(),
	text: z.string(),
	hostedUrl: z.string(),
	createdAt: z.number().nullish(),
	workplaceType: z.string().nullish(),
	description: z.string().nullish(),
	additional: z.string().nullish(),
	lists: z.array(z.object({ text: z.string(), content: z.string() })).nullish(),
	categories: z
		.object({
			location: z.string().nullish(),
			allLocations: z.array(z.string()).nullish(),
			commitment: z.string().nullish(),
			team: z.string().nullish(),
			department: z.string().nullish()
		})
		.nullish(),
	salaryRange: z
		.object({
			min: z.number().nullish(),
			max: z.number().nullish(),
			currency: z.string().nullish(),
			interval: z.string().nullish()
		})
		.nullish()
});
type Listing = z.infer<typeof listingSchema>;

const PERIODS: Record<string, SalaryPeriod> = {
	'per-year-salary': 'YEAR',
	'per-month-salary': 'MONTH',
	'per-week-salary': 'UNKNOWN',
	'per-day-wage': 'DAY',
	'per-hour-wage': 'HOUR'
};

function mapSalary(range: Listing['salaryRange']) {
	const min = range?.min || undefined;
	const max = range?.max || undefined;
	if (!min && !max) return undefined;
	if (min && max && min > max) return undefined;
	return {
		min,
		max,
		currency: range?.currency || undefined,
		period: PERIODS[range?.interval ?? ''] ?? 'UNKNOWN',
		isEstimated: false
	};
}

const escapeHtml = (value: string) =>
	value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function mapListing(raw: Record<string, unknown>, company: CompanyBoard) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.text);
	// Lever splits a posting into an intro, titled lists and a closing part.
	const description = [
		listing.description ?? '',
		...(listing.lists ?? []).map((list) => `<h3>${escapeHtml(list.text)}</h3>${list.content}`),
		listing.additional ?? ''
	].join('\n');
	const descriptionText = htmlToText(description);
	const categories = listing.categories;
	const location = categories?.allLocations?.join('; ') || categories?.location || undefined;
	const { description: _d, descriptionPlain: _dp, lists: _l, additional: _a, ...rawData } = raw;
	return {
		externalId: listing.id,
		title,
		company: company.name,
		description,
		descriptionText,
		location: parseLocation(location),
		workMode: mapWorkMode(listing.workplaceType ?? location),
		// "Permanent" and other labels that name no schedule stay UNKNOWN.
		employmentType: mapEmploymentType(categories?.commitment ?? undefined),
		experienceLevel: inferExperienceLevel(title),
		salary: mapSalary(listing.salaryRange),
		requirements: {
			skills: extractSkills(categories?.team ?? '', title, descriptionText),
			qualifications: []
		},
		// Lever asks to send applicants to the Lever-hosted posting (TASKS.md D30).
		applicationUrl: listing.hostedUrl,
		sourceUrl: listing.hostedUrl,
		postedAt: listing.createdAt ? new Date(listing.createdAt).toISOString() : undefined,
		rawData
	};
}

function readListings(data: unknown): Record<string, unknown>[] {
	if (!Array.isArray(data)) {
		throw new CollectionFailure('INVALID_RESPONSE', 'Lever returned an unexpected format.', {
			recoverable: true
		});
	}
	return data.filter(
		(item): item is Record<string, unknown> => typeof item === 'object' && item !== null
	);
}

/** Lever Postings API, one request per company (COLLECTION_STRATEGY.md §4.9). */
export const leverAdapter: JobSourceAdapter = {
	sourceId: 'lever',
	capabilities: SOURCE_CATALOG.lever.capabilities,
	getStatus: async () => 'ACTIVE',
	collect: (options) =>
		collectCompanyBoards(
			{
				sourceId: 'lever',
				name: 'Lever',
				apiUrl: SOURCE_CATALOG.lever.companyBoard!.apiUrl,
				readListings,
				map: mapListing
			},
			options
		)
};
