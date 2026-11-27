import { SOURCE_CATALOG, type JobSourceSlug } from '#entities/job-source';
import { failedResult, type JobSourceAdapter } from '../../model/collection.types';

/**
 * Placeholder for a restricted platform (LinkedIn, Glints, Indeed, Wellfound). It never contacts
 * the platform: no permitted automated method exists (COLLECTION_STRATEGY.md §4.3–4.6).
 */
export function createUnavailableAdapter(sourceId: JobSourceSlug): JobSourceAdapter {
	const { name, capabilities } = SOURCE_CATALOG[sourceId];
	return {
		sourceId,
		capabilities,
		getStatus: async () => 'UNAVAILABLE',
		collect: async () =>
			failedResult(sourceId, {
				code: 'SOURCE_UNAVAILABLE',
				message: `No authorized automated collection method is available for ${name}.`,
				recoverable: false
			})
	};
}
