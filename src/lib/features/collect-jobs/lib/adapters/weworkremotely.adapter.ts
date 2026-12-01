import { SOURCE_CATALOG } from '#entities/job-source';
import type { JobSourceAdapter } from '../../model/collection.types';
import { CollectionFailure, fetchText } from '../http';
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

export const WE_WORK_REMOTELY_FEED_URL = 'https://weworkremotely.com/remote-jobs.rss';

const FIELDS = [
	'title',
	'link',
	'guid',
	'pubDate',
	'expires_at',
	'region',
	'country',
	'state',
	'type',
	'category',
	'skills'
] as const;

/** Parses RSS with the browser's XML parser, which never loads external entities. */
export function parseRss(xml: string): Element[] {
	const document = new DOMParser().parseFromString(xml, 'application/xml');
	if (
		document.getElementsByTagName('parsererror').length > 0 ||
		!document.querySelector('channel')
	) {
		throw new CollectionFailure('INVALID_RESPONSE', 'We Work Remotely returned an invalid feed.', {
			recoverable: true
		});
	}
	return [...document.querySelectorAll('channel > item')];
}

const read = (item: Element, tag: string) =>
	normalizeText(item.getElementsByTagName(tag)[0]?.textContent);

function mapItem(item: Element) {
	const fields = Object.fromEntries(FIELDS.map((tag) => [tag, read(item, tag)]));
	// Titles read "Company: Role". Without that separator the company is unknown, so the
	// listing is rejected instead of guessed.
	const separator = fields.title.indexOf(': ');
	const company = separator > 0 ? fields.title.slice(0, separator).trim() : '';
	const title = separator > 0 ? fields.title.slice(separator + 2).trim() : '';
	const description = item.getElementsByTagName('description')[0]?.textContent ?? '';
	const descriptionText = htmlToText(description);
	const location = parseLocation(fields.region || fields.country);
	return {
		externalId: fields.guid || undefined,
		title,
		company,
		description,
		descriptionText,
		location,
		workMode: 'REMOTE',
		employmentType: mapEmploymentType(fields.type),
		experienceLevel: inferExperienceLevel(title),
		requirements: {
			skills: extractSkills(fields.skills, title, descriptionText),
			qualifications: []
		},
		applicationUrl: fields.link,
		sourceUrl: fields.link,
		postedAt: toTimestamp(fields.pubDate),
		expiresAt: toTimestamp(fields.expires_at),
		rawData: fields
	};
}

/** We Work Remotely public RSS feed (COLLECTION_STRATEGY.md §4.2). */
export const weWorkRemotelyAdapter: JobSourceAdapter = {
	sourceId: 'weworkremotely',
	capabilities: SOURCE_CATALOG.weworkremotely.capabilities,
	getStatus: async () => 'ACTIVE',
	async collect({ signal }) {
		const xml = await fetchText(WE_WORK_REMOTELY_FEED_URL, 'We Work Remotely', { signal });
		return buildResult('weworkremotely', parseRss(xml), mapItem);
	}
};
