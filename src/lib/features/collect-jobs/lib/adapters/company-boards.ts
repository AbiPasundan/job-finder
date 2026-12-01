import type { CompanyBoard, JobSourceSlug } from '#entities/job-source';
import type { CollectionOptions, CollectionResult } from '../../model/collection.types';
import { CollectionFailure, fetchText } from '../http';
import { buildResult } from './build-result';
import { parseJson } from './parse-json';

interface CompanyBoardSource<T> {
	sourceId: JobSourceSlug;
	name: string;
	apiUrl: (token: string) => string;
	/** The listings of one board response; throws `CollectionFailure` for an unexpected shape. */
	readListings: (data: unknown) => T[];
	map: (listing: T, company: CompanyBoard) => unknown;
}

/**
 * Collects the boards of the user's companies one at a time (TASKS.md D28). A failing company is
 * reported by name and never stops the others; a 429 stops this source for the run, because the
 * whole provider is limiting requests.
 */
export async function collectCompanyBoards<T>(
	source: CompanyBoardSource<T>,
	{ companies = [], signal }: CollectionOptions
): Promise<CollectionResult> {
	const merged: CollectionResult = {
		sourceId: source.sourceId,
		status: 'COMPLETED',
		jobs: [],
		statistics: { jobsFound: 0, jobsAccepted: 0, duplicatesDetected: 0 },
		errors: []
	};
	let failedCompanies = 0;
	for (const [index, company] of companies.entries()) {
		if (signal?.aborted) {
			throw new CollectionFailure('CANCELLED', 'Collection was cancelled.', { recoverable: true });
		}
		const label = `${source.name} (${company.name})`;
		try {
			const body = await fetchText(source.apiUrl(company.token), label, { signal });
			const listings = source.readListings(parseJson(body, label));
			const result = buildResult(source.sourceId, listings, (listing) =>
				source.map(listing, company)
			);
			merged.jobs.push(...result.jobs);
			merged.statistics.jobsFound += result.statistics.jobsFound;
			merged.statistics.jobsAccepted += result.statistics.jobsAccepted;
			merged.errors.push(
				...result.errors.map((error) => ({
					...error,
					message: `${company.name}: ${error.message}`
				}))
			);
		} catch (error) {
			if (!(error instanceof CollectionFailure) || error.code === 'CANCELLED') throw error;
			failedCompanies++;
			merged.errors.push(error.toErrorInput());
			if (error.code === 'RATE_LIMITED') {
				failedCompanies += companies.length - index - 1;
				const skipped = companies.slice(index + 1).map((rest) => rest.name);
				if (skipped.length > 0) {
					merged.errors.push({
						code: 'RATE_LIMITED',
						message: `${source.name} is limiting requests; not requested this time: ${skipped.join(', ')}.`,
						recoverable: true
					});
				}
				break;
			}
		}
	}
	merged.status =
		companies.length > 0 && failedCompanies === companies.length
			? 'FAILED'
			: merged.errors.length > 0
				? 'PARTIAL'
				: 'COMPLETED';
	return merged;
}
