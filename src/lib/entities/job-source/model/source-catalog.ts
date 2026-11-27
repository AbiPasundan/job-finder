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
}

const NO_CAPABILITIES: SourceCapabilities = {
	keywords: false,
	locations: false,
	maxResults: false
};
// Both public feeds return the full listing; keywords, locations and limits are applied locally.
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
	linkedin: restricted('linkedin', 'LinkedIn', 'https://www.linkedin.com/jobs/search/'),
	glints: restricted('glints', 'Glints', 'https://glints.com/'),
	indeed: restricted('indeed', 'Indeed', 'https://www.indeed.com/'),
	wellfound: restricted('wellfound', 'Wellfound', 'https://wellfound.com/jobs')
};
