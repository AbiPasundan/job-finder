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

/** One request per run; the feed holds only the last 7 days, at most 100 per page. */
export const JOBICY_API_URL = 'https://jobicy.com/api/jobs?count=100';

/** Fields read from one listing, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	id: z.union([z.string(), z.number()]).transform(String),
	url: z.string(),
	jobTitle: z.string(),
	companyName: z.string(),
	jobDescription: z.string().optional(),
	jobGeo: z.string().optional(),
	jobLevel: z.string().optional(),
	jobType: z.array(z.string()).optional(),
	jobIndustry: z.array(z.string()).optional(),
	pubDate: z.string().optional(),
	expiryDate: z.string().optional(),
	salaryMin: z.number().optional(),
	salaryMax: z.number().optional(),
	salaryCurrency: z.string().optional(),
	salaryPeriod: z.string().optional()
});

const PERIODS: Record<string, SalaryPeriod> = {
	hourly: 'HOUR',
	daily: 'DAY',
	monthly: 'MONTH',
	yearly: 'YEAR',
	annual: 'YEAR'
};

function mapSalary({ salaryMin, salaryMax, salaryCurrency, salaryPeriod }: Listing) {
	const min = salaryMin || undefined;
	const max = salaryMax || undefined;
	if (!min && !max) return undefined;
	// A reversed range is a data error; dropping the salary keeps the rest of the listing.
	if (min && max && min > max) return undefined;
	return {
		min,
		max,
		currency: salaryCurrency || undefined,
		period: PERIODS[salaryPeriod?.toLowerCase() ?? ''] ?? 'UNKNOWN',
		isEstimated: false
	};
}
type Listing = z.infer<typeof listingSchema>;

function mapListing(raw: Record<string, unknown>) {
	const listing = listingSchema.parse(raw);
	const title = normalizeText(listing.jobTitle);
	const descriptionText = htmlToText(listing.jobDescription ?? '');
	const industries = (listing.jobIndustry ?? []).join(', ');
	// "Any" and missing levels fall back to the seniority words in the title.
	const level = inferExperienceLevel(listing.jobLevel ?? '');
	const { jobDescription: _description, jobExcerpt: _excerpt, ...rawData } = raw;
	return {
		externalId: listing.id,
		title,
		company: normalizeText(listing.companyName),
		description: listing.jobDescription ?? '',
		descriptionText,
		location: parseLocation(listing.jobGeo),
		workMode: 'REMOTE',
		employmentType: mapEmploymentType((listing.jobType ?? []).join(', ')),
		experienceLevel: level === 'UNKNOWN' ? inferExperienceLevel(title) : level,
		salary: mapSalary(listing),
		requirements: {
			skills: extractSkills(industries, title, descriptionText),
			qualifications: []
		},
		// Jobicy's terms: apply links go to the original Jobicy job page.
		applicationUrl: listing.url,
		sourceUrl: listing.url,
		postedAt: toTimestamp(listing.pubDate),
		expiresAt: toTimestamp(listing.expiryDate),
		rawData
	};
}

/** Jobicy public JSON API (COLLECTION_STRATEGY.md §4.7). */
export const jobicyAdapter: JobSourceAdapter = {
	sourceId: 'jobicy',
	capabilities: SOURCE_CATALOG.jobicy.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		const body = await fetchText(JOBICY_API_URL, 'Jobicy', { signal });
		return buildResult('jobicy', readList(parseJson(body, 'Jobicy'), 'jobs', 'Jobicy'), mapListing);
	}
};
