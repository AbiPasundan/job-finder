import type { Job } from '#entities/job';
import { findSkillsInText } from '#entities/skill';
import type { EmploymentType, ExperienceLevel, WorkMode } from '#shared/types';

/** Collapses runs of whitespace into one space and trims. */
export function normalizeText(value: string | undefined | null): string {
	return (value ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Plain text of untrusted HTML. DOMParser builds an inert document: scripts never run and
 * resources never load. Browser only.
 */
export function htmlToText(html: string): string {
	const withBreaks = html.replace(/<(br|\/p|\/li|\/h[1-6]|\/div|\/tr)\b[^>]*>/gi, '$&\n');
	const body = new DOMParser().parseFromString(withBreaks, 'text/html').body;
	// Script and style contents are code, not description text.
	body.querySelectorAll('script, style, noscript, template').forEach((element) => element.remove());
	const text = body.textContent ?? '';
	return text
		.split('\n')
		.map((line) => normalizeText(line))
		.join('\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/** ISO 8601 UTC from a date string or Unix seconds; `undefined` when unparseable. */
export function toTimestamp(value: string | number | undefined | null): string | undefined {
	if (value === undefined || value === null || value === '') return undefined;
	const date = typeof value === 'number' ? new Date(value * 1000) : new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

const EMPLOYMENT_PATTERNS: [RegExp, EmploymentType][] = [
	[/\bfull[\s-]?time\b/i, 'FULL_TIME'],
	[/\bpart[\s-]?time\b/i, 'PART_TIME'],
	[/\bintern(ship)?\b/i, 'INTERNSHIP'],
	[/\bfreelance\b/i, 'FREELANCE'],
	[/\btemporary\b|\btemp\b/i, 'TEMPORARY'],
	[/\bcontract(or)?\b/i, 'CONTRACT']
];

export function mapEmploymentType(value: string | undefined): EmploymentType {
	if (!value) return 'UNKNOWN';
	return EMPLOYMENT_PATTERNS.find(([pattern]) => pattern.test(value))?.[1] ?? 'UNKNOWN';
}

/** Work mode from a source's label or location text; hybrid wins over a mention of remote. */
export function mapWorkMode(value: string | undefined): WorkMode {
	if (!value) return 'UNKNOWN';
	if (/\bhybrid\b/i.test(value)) return 'HYBRID';
	if (/\bremote\b/i.test(value)) return 'REMOTE';
	if (/\b(on[\s-]?site|in[\s-]office)\b/i.test(value)) return 'ONSITE';
	return 'UNKNOWN';
}

// Only explicit seniority words in the title count; anything else stays UNKNOWN.
const LEVEL_PATTERNS: [RegExp, ExperienceLevel][] = [
	[/\b(chief|vp|vice president|head of|director)\b/i, 'EXECUTIVE'],
	[/\b(lead|principal|staff)\b/i, 'LEAD'],
	[/\b(senior|sr\.?)(?=\s|$)/i, 'SENIOR'],
	[/\b(mid[\s-]?level|intermediate)\b/i, 'MID_LEVEL'],
	[/\b(junior|jr\.?)(?=\s|$)/i, 'JUNIOR'],
	[/\b(entry[\s-]?level|graduate|intern)\b/i, 'ENTRY_LEVEL']
];

export function inferExperienceLevel(title: string): ExperienceLevel {
	return LEVEL_PATTERNS.find(([pattern]) => pattern.test(title))?.[1] ?? 'UNKNOWN';
}

const WORLDWIDE = /\b(worldwide|anywhere|global(ly)?)\b/i;

// "X Only" restrictions used by the supported feeds, mapped to one country name.
const COUNTRY_ALIASES: Record<string, string> = {
	us: 'United States',
	usa: 'United States',
	'united states': 'United States',
	uk: 'United Kingdom',
	'united kingdom': 'United Kingdom',
	canada: 'Canada',
	germany: 'Germany',
	philippines: 'Philippines',
	indonesia: 'Indonesia',
	india: 'India',
	australia: 'Australia'
};

/**
 * Location of a remote listing. `isWorldwide` is set only when the source says so explicitly:
 * "remote" alone does not mean every country is eligible.
 */
export function parseLocation(raw: string | undefined): Job['location'] {
	const text = normalizeText(raw);
	if (!text) return {};
	if (WORLDWIDE.test(text)) return { raw: text, isWorldwide: true };
	const country = COUNTRY_ALIASES[text.replace(/\s+only$/i, '').toLowerCase()];
	return country ? { raw: text, country, isWorldwide: false } : { raw: text };
}

const TRACKING_PARAMS = /^(utm_|ref$|ref_|source$|fbclid$|gclid$)/i;

/**
 * Comparison form of a job URL: lower-case host, no fragment, no tracking parameters, no
 * trailing slash. Returns `undefined` for anything that is not an http(s) URL.
 */
export function canonicalizeUrl(value: string): string | undefined {
	let url: URL;
	try {
		url = new URL(value.trim());
	} catch {
		return undefined;
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
	url.hash = '';
	url.protocol = 'https:';
	url.hostname = url.hostname.replace(/^www\./, '');
	for (const key of [...url.searchParams.keys()]) {
		if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
	}
	url.searchParams.sort();
	url.pathname = url.pathname.replace(/\/+$/, '') || '/';
	return url.toString();
}

/** Known skills mentioned in any of the texts, as display labels. */
export function extractSkills(...texts: (string | undefined)[]): string[] {
	return findSkillsInText(texts.filter(Boolean).join('\n'));
}
