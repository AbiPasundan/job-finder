import type { SourceConfiguration } from '#entities/job-source';
import type { NormalizedJobInput } from '../model/collection.types';

const includesAny = (text: string, terms: string[]) =>
	terms.some((term) => text.includes(term.toLowerCase()));

/**
 * Applies a source's keywords, locations and limit to the listings it returned. The supported
 * feeds offer no server-side search, so this is done locally (COLLECTION_STRATEGY.md §4.1).
 */
export function filterJobs(
	jobs: NormalizedJobInput[],
	{ searchKeywords, locations, maxResults }: SourceConfiguration
): NormalizedJobInput[] {
	const matching = jobs.filter((job) => {
		const text = [job.title, job.company, job.requirements.skills.join(' '), job.descriptionText]
			.join('\n')
			.toLowerCase();
		const place = [job.location.raw, job.location.country].join(' ').toLowerCase();
		const keywordMatch = searchKeywords.length === 0 || includesAny(text, searchKeywords);
		// A listing open worldwide is open in every requested location.
		const locationMatch =
			locations.length === 0 || job.location.isWorldwide === true || includesAny(place, locations);
		return keywordMatch && locationMatch;
	});
	return maxResults === undefined ? matching : matching.slice(0, maxResults);
}
