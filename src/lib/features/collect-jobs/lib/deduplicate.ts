import type { Job } from '#entities/job';

const COMPANY_SUFFIXES = /\b(inc|llc|ltd|limited|gmbh|corp|corporation|co|plc|pte|pt|bv|sa)\b/g;

const comparable = (value: string) =>
	value
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^\p{L}\p{N}]+/gu, ' ')
		.trim();

export const normalizeCompanyKey = (company: string) =>
	comparable(company).replace(COMPANY_SUFFIXES, '').replace(/\s+/g, ' ').trim();

function locationKey(location: Job['location']): string {
	if (location.isWorldwide) return 'worldwide';
	return comparable(location.country ?? location.raw ?? '');
}

/**
 * Company + title + location key (DATA_MODEL.md §8.2). Only a fallback: it is used to merge
 * listings from different sources, never to merge two listings of the same source.
 */
export function createDeduplicationKey(job: Pick<Job, 'company' | 'title' | 'location'>): string {
	return [normalizeCompanyKey(job.company), comparable(job.title), locationKey(job.location)].join(
		'|'
	);
}

/** True when the key names a location, so that it is specific enough to merge on. */
export const hasLocation = (key: string) => !key.endsWith('|');

/** Short stable fingerprint (FNV-1a) used to detect changed listings. */
export function hashContent(value: unknown): string {
	let hash = 0x811c9dc5;
	for (const char of JSON.stringify(value)) {
		hash ^= char.codePointAt(0)!;
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, '0');
}
