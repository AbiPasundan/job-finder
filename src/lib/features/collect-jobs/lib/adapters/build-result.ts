import type { JobSourceSlug } from '#entities/job-source';
import {
	normalizedJobInputSchema,
	type CollectionResult,
	type NormalizedJobInput
} from '../../model/collection.types';

/**
 * Maps every raw record and keeps the ones that pass validation. Rejected records are counted
 * and reported, never replaced by placeholders (COLLECTION_STRATEGY.md §8.1).
 */
export function buildResult<T>(
	sourceId: JobSourceSlug,
	records: T[],
	map: (record: T) => unknown
): CollectionResult {
	const jobs: NormalizedJobInput[] = [];
	for (const record of records) {
		let mapped: unknown;
		try {
			mapped = map(record);
		} catch {
			continue;
		}
		const parsed = normalizedJobInputSchema.safeParse(mapped);
		if (parsed.success) jobs.push(parsed.data);
	}
	const rejected = records.length - jobs.length;
	return {
		sourceId,
		status: rejected === 0 ? 'COMPLETED' : jobs.length > 0 ? 'PARTIAL' : 'FAILED',
		jobs,
		statistics: { jobsFound: records.length, jobsAccepted: jobs.length, duplicatesDetected: 0 },
		errors:
			rejected === 0
				? []
				: [
						{
							code: 'VALIDATION_ERROR',
							message: `${rejected} of ${records.length} listing(s) were skipped because required information was missing or invalid.`,
							recoverable: false
						}
					]
	};
}
