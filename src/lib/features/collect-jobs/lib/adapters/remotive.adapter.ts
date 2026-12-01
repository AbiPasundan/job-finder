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
	parseLocation,
	toTimestamp
} from '../normalize';
import { buildResult } from './build-result';
import { parseJson, readList } from './parse-json';

export const REMOTIVE_API_URL = 'https://remotive.com/api/remote-jobs';

/** Fields read from one listing, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	id: z.union([z.string(), z.number()]).transform(String),
	url: z.string(),
	title: z.string(),
	company_name: z.string(),
	description: z.string().optional(),
	category: z.string().optional(),
	tags: z.array(z.string()).optional(),
	job_type: z.string().optional(),
	publication_date: z.string().optional(),
	candidate_required_location: z.string().optional(),
	salary: z.string().optional()
});

const AMOUNT = String.raw`(\d{1,3}(?:,\d{3})+|\d+)(k)?`;
// The whole text must be "$A", "$A - $B" or either with "/hour", "/month" or "/year".
const SALARY = new RegExp(
	String.raw`^\$${AMOUNT}(?:\s*-\s*\$?${AMOUNT})?\s*(?:\/\s*(hour|hr|month|year|yr))?$`,
	'i'
);
const PERIODS: Record<string, SalaryPeriod> = {
	hour: 'HOUR',
	hr: 'HOUR',
	month: 'MONTH',
	year: 'YEAR',
	yr: 'YEAR'
};

/**
 * Remotive salaries are free text ("$57K - $67K", "$14/hour", "OTE $25k - $35k"). Only plain
 * dollar amounts are parsed; anything else ("$35,3k", extra words) stays in the raw data. A
 * missing period is UNKNOWN rather than assumed yearly.
 */
export function parseRemotiveSalary(text: string | undefined) {
	const match = SALARY.exec(normalizeText(text));
	if (!match) return undefined;
	const [, minDigits, minK, maxDigits, maxK, period] = match;
	const amount = (digits: string, thousands?: string) =>
		Number(digits.replaceAll(',', '')) * (thousands ? 1000 : 1);
	const min = amount(minDigits, minK);
	const max = maxDigits ? amount(maxDigits, maxK) : undefined;
	if (max !== undefined && min > max) return undefined;
	return {
		min,
		max,
		currency: 'USD',
		period: period ? PERIODS[period.toLowerCase()] : ('UNKNOWN' as const),
		isEstimated: false
	};
}

function mapListing(raw: Record<string, unknown>) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.title);
	const descriptionText = htmlToText(listing.description ?? '');
	const { description: _description, ...rawData } = raw;
	// Dates come without a time zone; Remotive publishes them in UTC.
	const published = listing.publication_date?.replace(/(T[\d:.]+)$/, '$1Z');
	return {
		externalId: listing.id,
		title,
		company: normalizeText(listing.company_name),
		description: listing.description ?? '',
		descriptionText,
		location: parseLocation(listing.candidate_required_location),
		workMode: 'REMOTE',
		employmentType: mapEmploymentType(listing.job_type?.replaceAll('_', ' ')),
		experienceLevel: inferExperienceLevel(title),
		salary: parseRemotiveSalary(listing.salary),
		requirements: {
			skills: extractSkills((listing.tags ?? []).join(', '), title, descriptionText),
			qualifications: []
		},
		// Remotive's terms: link back to the Remotive URL and name Remotive as the source.
		applicationUrl: listing.url,
		sourceUrl: listing.url,
		postedAt: toTimestamp(published),
		rawData
	};
}

/** Remotive public JSON API (COLLECTION_STRATEGY.md §4.7). */
export const remotiveAdapter: JobSourceAdapter = {
	sourceId: 'remotive',
	capabilities: SOURCE_CATALOG.remotive.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		// No retries: Remotive blocks more than 2 requests a minute.
		const body = await fetchText(REMOTIVE_API_URL, 'Remotive', { signal, retries: 0 });
		return buildResult(
			'remotive',
			readList(parseJson(body, 'Remotive'), 'jobs', 'Remotive'),
			mapListing
		);
	}
};
