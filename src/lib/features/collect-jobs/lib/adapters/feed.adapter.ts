import { SOURCE_CATALOG, type JobSourceSlug } from '#entities/job-source';
import { failedResult, type JobSourceAdapter } from '../../model/collection.types';

/**
 * Adapter shell for a supported public feed. The integration is permitted, so its status is
 * ACTIVE, but no request is made yet.
 * shortcut: collect() reports a failure until the M6 client, parser and mapper replace it.
 */
export function createFeedAdapter(sourceId: JobSourceSlug): JobSourceAdapter {
	const { name, capabilities } = SOURCE_CATALOG[sourceId];
	return {
		sourceId,
		capabilities,
		getStatus: async () => 'ACTIVE',
		collect: async () =>
			failedResult(sourceId, {
				code: 'COLLECTION_ERROR',
				message: `${name} collection is not implemented yet.`,
				recoverable: false
			})
	};
}
