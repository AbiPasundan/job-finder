import type { JobSourceSlug } from './job-source.schema';

export type IntegrationMethod = 'JSON_API' | 'RSS' | 'NONE';

/** Which user settings a source can actually use when collecting. */
export interface SourceCapabilities {
	keywords: boolean;
	locations: boolean;
	maxResults: boolean;
}

export interface SourceDefinition {
	slug: JobSourceSlug;
	name: string;
	method: IntegrationMethod;
	/** False while no permitted automated integration exists (COLLECTION_STRATEGY.md §2). */
	isSupported: boolean;
	enabledByDefault: boolean;
	capabilities: SourceCapabilities;
	/** Where the user can search manually; restricted sources offer only this. */
	websiteUrl: string;
	/**
	 * Set for sources that read one company's job board per request (TASKS.md D27): the public
	 * API URL of a board, and where the user finds the board name.
	 */
	companyBoard?: {
		apiUrl: (token: string) => string;
		/** Example board page; `{name}` marks the board name. */
		pageExample: string;
	};
	/** Shortest time between two requests, from the source's published limits (TASKS.md D19). */
	minIntervalMinutes?: number;
}

const NO_CAPABILITIES: SourceCapabilities = {
	keywords: false,
	locations: false,
	maxResults: false
};
// The public feeds return the full listing; keywords, locations and limits are applied locally.
const FEED_CAPABILITIES: SourceCapabilities = { keywords: true, locations: true, maxResults: true };

function restricted(slug: JobSourceSlug, name: string, websiteUrl: string): SourceDefinition {
	return {
		slug,
		name,
		method: 'NONE',
		isSupported: false,
		enabledByDefault: false,
		capabilities: NO_CAPABILITIES,
		websiteUrl
	};
}

/**
 * A company job board API: off until the user adds companies, at most one pass an hour because
 * the providers publish no rate limits (TASKS.md D28).
 */
function companyBoardSource(
	slug: JobSourceSlug,
	name: string,
	websiteUrl: string,
	companyBoard: NonNullable<SourceDefinition['companyBoard']>
): SourceDefinition {
	return {
		slug,
		name,
		method: 'JSON_API',
		isSupported: true,
		enabledByDefault: false,
		capabilities: FEED_CAPABILITIES,
		websiteUrl,
		companyBoard,
		minIntervalMinutes: 60
	};
}

/** Static facts about every target platform (COLLECTION_STRATEGY.md §2, §5). */
export const SOURCE_CATALOG: Record<JobSourceSlug, SourceDefinition> = {
	remoteok: {
		slug: 'remoteok',
		name: 'Remote OK',
		method: 'JSON_API',
		isSupported: true,
		enabledByDefault: true,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://remoteok.com'
	},
	weworkremotely: {
		slug: 'weworkremotely',
		name: 'We Work Remotely',
		method: 'RSS',
		isSupported: true,
		enabledByDefault: true,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://weworkremotely.com'
	},
	jobicy: {
		slug: 'jobicy',
		name: 'Jobicy',
		method: 'JSON_API',
		isSupported: true,
		enabledByDefault: true,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://jobicy.com',
		// Jobicy: "Start a new automated pass no more than once per hour."
		minIntervalMinutes: 60
	},
	arbeitnow: {
		slug: 'arbeitnow',
		name: 'Arbeitnow',
		method: 'JSON_API',
		isSupported: true,
		// Mostly on-site jobs in Germany, often in German (TASKS.md D20).
		enabledByDefault: false,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://www.arbeitnow.com',
		minIntervalMinutes: 60
	},
	remotive: {
		slug: 'remotive',
		name: 'Remotive',
		method: 'JSON_API',
		isSupported: true,
		enabledByDefault: true,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://remotive.com',
		// Remotive advises at most 4 requests a day.
		minIntervalMinutes: 360
	},
	himalayas: {
		slug: 'himalayas',
		name: 'Himalayas',
		// Read through the job feed relay: the API sends no CORS header (TASKS.md D22).
		method: 'JSON_API',
		isSupported: true,
		enabledByDefault: true,
		capabilities: FEED_CAPABILITIES,
		websiteUrl: 'https://himalayas.app/jobs',
		// The relay is cached for 30 minutes and Himalayas itself for an hour or more.
		minIntervalMinutes: 60
	},
	greenhouse: companyBoardSource('greenhouse', 'Greenhouse', 'https://www.greenhouse.com', {
		apiUrl: (token) =>
			`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`,
		pageExample: 'job-boards.greenhouse.io/{name}'
	}),
	lever: companyBoardSource('lever', 'Lever', 'https://www.lever.co', {
		apiUrl: (token) => `https://api.lever.co/v0/postings/${encodeURIComponent(token)}?mode=json`,
		pageExample: 'jobs.lever.co/{name}'
	}),
	ashby: companyBoardSource('ashby', 'Ashby', 'https://www.ashbyhq.com', {
		apiUrl: (token) =>
			`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(token)}?includeCompensation=true`,
		pageExample: 'jobs.ashbyhq.com/{name}'
	}),
	linkedin: restricted('linkedin', 'LinkedIn', 'https://www.linkedin.com/jobs/search/'),
	glints: restricted('glints', 'Glints', 'https://glints.com/'),
	indeed: restricted('indeed', 'Indeed', 'https://www.indeed.com/'),
	wellfound: restricted('wellfound', 'Wellfound', 'https://wellfound.com/jobs')
};
