import { z } from 'zod';
import { SOURCE_CATALOG, type CompanyBoard } from '#entities/job-source';
import type { SalaryPeriod } from '#shared/types';
import type { JobSourceAdapter } from '../../model/collection.types';
import {
	extractSkills,
	htmlToText,
	inferExperienceLevel,
	mapEmploymentType,
	mapWorkMode,
	normalizeText,
	parseLocation,
	toTimestamp
} from '../normalize';
import { collectCompanyBoards } from './company-boards';
import { readList } from './parse-json';

const componentSchema = z.object({
	compensationType: z.string().nullish(),
	interval: z.string().nullish(),
	currencyCode: z.string().nullish(),
	minValue: z.number().nullish(),
	maxValue: z.number().nullish()
});

/** Fields read from one Ashby posting, as verified against the live API on 2026-12-01. */
const listingSchema = z.object({
	id: z.string(),
	title: z.string(),
	jobUrl: z.string(),
	isListed: z.boolean().nullish(),
	location: z.string().nullish(),
	secondaryLocations: z.array(z.object({ location: z.string() })).nullish(),
	employmentType: z.string().nullish(),
	workplaceType: z.string().nullish(),
	isRemote: z.boolean().nullish(),
	department: z.string().nullish(),
	team: z.string().nullish(),
	descriptionHtml: z.string().nullish(),
	publishedAt: z.string().nullish(),
	shouldDisplayCompensationOnJobPostings: z.boolean().nullish(),
	compensation: z.object({ summaryComponents: z.array(componentSchema).nullish() }).nullish()
});
type Listing = z.infer<typeof listingSchema>;

const PERIODS: Record<string, SalaryPeriod> = {
	'1 YEAR': 'YEAR',
	'1 MONTH': 'MONTH',
	'1 DAY': 'DAY',
	'1 HOUR': 'HOUR'
};

function mapSalary(listing: Listing) {
	if (!listing.shouldDisplayCompensationOnJobPostings) return undefined;
	const salary = listing.compensation?.summaryComponents?.find(
		(component) => component.compensationType === 'Salary'
	);
	const min = salary?.minValue || undefined;
	const max = salary?.maxValue || undefined;
	if (!min && !max) return undefined;
	if (min && max && min > max) return undefined;
	return {
		min,
		max,
		currency: salary?.currencyCode || undefined,
		period: PERIODS[salary?.interval ?? ''] ?? 'UNKNOWN',
		isEstimated: false
	};
}

function mapListing(raw: Record<string, unknown>, company: CompanyBoard) {
	const listing = listingSchema.parse(raw);
	// Unlisted postings are meant to be reached by direct link only (TASKS.md D29).
	if (listing.isListed === false) throw new Error('Unlisted posting');
	const title = normalizeText(listing.title);
	const description = listing.descriptionHtml ?? '';
	const descriptionText = htmlToText(description);
	const location = [listing.location, ...(listing.secondaryLocations ?? []).map((l) => l.location)]
		.filter(Boolean)
		.join('; ');
	const workMode = mapWorkMode(listing.workplaceType ?? undefined);
	const { descriptionHtml: _html, descriptionPlain: _plain, ...rawData } = raw;
	return {
		externalId: listing.id,
		title,
		company: company.name,
		description,
		descriptionText,
		location: parseLocation(location),
		workMode: workMode === 'UNKNOWN' && listing.isRemote ? 'REMOTE' : workMode,
		// Ashby uses "FullTime", "PartTime", "Intern", "Contract", "Temporary".
		employmentType: mapEmploymentType(
			listing.employmentType?.replace(/([a-z])([A-Z])/g, '$1 $2') ?? undefined
		),
		experienceLevel: inferExperienceLevel(title),
		salary: mapSalary(listing),
		requirements: {
			skills: extractSkills(listing.department ?? '', listing.team ?? '', title, descriptionText),
			qualifications: []
		},
		applicationUrl: listing.jobUrl,
		sourceUrl: listing.jobUrl,
		postedAt: toTimestamp(listing.publishedAt),
		rawData
	};
}

/** Ashby public job posting API, one request per company (COLLECTION_STRATEGY.md §4.9). */
export const ashbyAdapter: JobSourceAdapter = {
	sourceId: 'ashby',
	capabilities: SOURCE_CATALOG.ashby.capabilities,
	getStatus: async () => 'ACTIVE',
	collect: (options) =>
		collectCompanyBoards(
			{
				sourceId: 'ashby',
				name: 'Ashby',
				apiUrl: SOURCE_CATALOG.ashby.companyBoard!.apiUrl,
				readListings: (data) => readList(data, 'jobs', 'Ashby'),
				map: mapListing
			},
			options
		)
};
