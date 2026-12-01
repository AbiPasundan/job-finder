/**
 * Same-origin relay for job APIs that send no CORS header, so a browser cannot read them
 * (TASKS.md M16, D22–D23). It is stateless and is not an open proxy: the client names one of
 * a fixed set of sources, and every upstream URL and parameter is hard-coded here. Requests
 * carry no keywords, CV or profile data; filtering stays in the browser.
 *
 * Written against the web-standard Request/Response API so the same handler runs as a Netlify
 * Function and inside the Vite dev and preview servers (vite.config.ts).
 */

export const config = { path: '/api/feeds/:source' };

const HIMALAYAS_FEED_URL = 'https://himalayas.app/jobs/api';
/** Himalayas allows at most 20 jobs per page ("limit (max 20)"). */
const HIMALAYAS_PAGE_SIZE = 20;
/** Pages per relay call: 100 jobs, newest first, within Himalayas' keyless limits. */
export const HIMALAYAS_MAX_PAGES = 5;

const UPSTREAM_TIMEOUT_MS = 15_000;
const MAX_UPSTREAM_BYTES = 5_000_000;
/**
 * Himalayas caches its responses "for an hour or more", so 30 minutes on the CDN keeps
 * listings at most ~1.5 h old while sending at most two upstream walks per hour for all users.
 */
const CDN_CACHE_SECONDS = 1800;

export class UpstreamError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly retryAfter?: string
	) {
		super(message);
	}
}

async function fetchJson(url: string, name: string): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(url, {
			headers: { Accept: 'application/json', 'User-Agent': 'JobFinder/1.0 (personal job search)' },
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
		});
	} catch {
		throw new UpstreamError(`${name} could not be reached.`, 502);
	}
	if (response.status === 429) {
		throw new UpstreamError(
			`${name} is rate limiting requests.`,
			429,
			response.headers.get('Retry-After') ?? undefined
		);
	}
	if (!response.ok) throw new UpstreamError(`${name} answered with HTTP ${response.status}.`, 502);
	const text = await response.text();
	if (text.length > MAX_UPSTREAM_BYTES) throw new UpstreamError(`${name} sent too much data.`, 502);
	try {
		return JSON.parse(text);
	} catch {
		throw new UpstreamError(`${name} returned data that is not JSON.`, 502);
	}
}

/**
 * Walks the newest pages of the Himalayas feed with `cursor`, stopping when a response has no
 * `nextCursor` (as documented) or after `HIMALAYAS_MAX_PAGES`. Jobs are de-duplicated by `guid`.
 */
async function fetchHimalayas(): Promise<unknown[]> {
	const jobs = new Map<string, unknown>();
	let cursor: string | undefined;
	for (let page = 0; page < HIMALAYAS_MAX_PAGES; page++) {
		const params = new URLSearchParams({ limit: String(HIMALAYAS_PAGE_SIZE) });
		if (cursor) params.set('cursor', cursor);
		const data = (await fetchJson(`${HIMALAYAS_FEED_URL}?${params}`, 'Himalayas')) as {
			jobs?: unknown;
			nextCursor?: unknown;
		} | null;
		if (!data || !Array.isArray(data.jobs)) {
			throw new UpstreamError('Himalayas returned an unexpected format.', 502);
		}
		for (const job of data.jobs) {
			const guid = (job as { guid?: unknown } | null)?.guid;
			if (typeof guid === 'string') jobs.set(guid, job);
		}
		if (typeof data.nextCursor !== 'string' || !data.nextCursor || data.jobs.length === 0) break;
		cursor = data.nextCursor;
	}
	return [...jobs.values()];
}

/** The only sources this relay serves (D25: Working Nomads is not integrated). */
const SOURCES: Record<string, () => Promise<unknown[]>> = { himalayas: fetchHimalayas };

const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers }
	});

const NO_STORE = { 'Cache-Control': 'no-store' };

export default async function handler(request: Request): Promise<Response> {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		return json({ error: 'Method not allowed.' }, 405, { ...NO_STORE, Allow: 'GET, HEAD' });
	}
	const source = /^\/api\/feeds\/([a-z]+)\/?$/.exec(new URL(request.url).pathname)?.[1];
	const fetchJobs = source ? Object.hasOwn(SOURCES, source) && SOURCES[source] : undefined;
	if (!source || !fetchJobs) return json({ error: 'Unknown job source.' }, 404, NO_STORE);

	try {
		const jobs = await fetchJobs();
		return json({ source, fetchedAt: new Date().toISOString(), jobs }, 200, {
			// Browsers always revalidate; the CDN shares one response across all visitors.
			'Cache-Control': 'public, max-age=0, must-revalidate',
			'Netlify-CDN-Cache-Control': `public, durable, max-age=${CDN_CACHE_SECONDS}`
		});
	} catch (error) {
		if (error instanceof UpstreamError) {
			return json({ error: error.message }, error.status, {
				...NO_STORE,
				...(error.retryAfter ? { 'Retry-After': error.retryAfter } : {})
			});
		}
		console.error('[job-feed] Unexpected failure', error);
		return json({ error: 'The job feed failed unexpectedly.' }, 500, NO_STORE);
	}
}
