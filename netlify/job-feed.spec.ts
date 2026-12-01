import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, { HIMALAYAS_MAX_PAGES } from './functions/job-feed';

const get = (path: string, method = 'GET') =>
	handler(new Request(`https://jobs.example.netlify.app${path}`, { method }));

const page = (guids: string[], nextCursor?: string) =>
	new Response(JSON.stringify({ jobs: guids.map((guid) => ({ guid, title: guid })), nextCursor }));

afterEach(() => vi.restoreAllMocks());

describe('job feed relay', () => {
	it('should only serve the allowed sources, without contacting anything else', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch');
		for (const path of [
			'/api/feeds/workingnomads',
			'/api/feeds/constructor',
			'/api/feeds/',
			'/api/feeds/https%3A%2F%2Fevil.example',
			'/api/feeds/himalayas/extra'
		]) {
			expect((await get(path)).status).toBe(404);
		}
		expect((await get('/api/feeds/himalayas', 'POST')).status).toBe(405);
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	it('should follow the Himalayas cursor, de-duplicate and cache the result', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValueOnce(page(['a', 'b'], 'c1'))
			.mockResolvedValueOnce(page(['b', 'c']));
		// Query parameters from the client are ignored: the upstream URL is fixed.
		const response = await get('/api/feeds/himalayas?limit=1000&url=https://evil.example');

		expect(response.status).toBe(200);
		expect(response.headers.get('Netlify-CDN-Cache-Control')).toBe('public, durable, max-age=1800');
		const body = await response.json();
		expect(body.source).toBe('himalayas');
		expect(body.jobs.map((job: { guid: string }) => job.guid)).toEqual(['a', 'b', 'c']);
		expect(fetchSpy.mock.calls.map(([url]) => String(url))).toEqual([
			'https://himalayas.app/jobs/api?limit=20',
			'https://himalayas.app/jobs/api?limit=20&cursor=c1'
		]);
	});

	it('should stop after the page limit', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockImplementation(async () => page([crypto.randomUUID()], 'more'));
		const body = await (await get('/api/feeds/himalayas')).json();
		expect(fetchSpy).toHaveBeenCalledTimes(HIMALAYAS_MAX_PAGES);
		expect(body.jobs).toHaveLength(HIMALAYAS_MAX_PAGES);
	});

	it('should report upstream failures without caching them', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
			new Response('', { status: 429, headers: { 'Retry-After': '120' } })
		);
		const limited = await get('/api/feeds/himalayas');
		expect(limited.status).toBe(429);
		expect(limited.headers.get('Retry-After')).toBe('120');
		expect(limited.headers.get('Cache-Control')).toBe('no-store');
		expect(limited.headers.get('Netlify-CDN-Cache-Control')).toBeNull();

		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('<html>down</html>'));
		const invalid = await get('/api/feeds/himalayas');
		expect(invalid.status).toBe(502);
		expect(await invalid.json()).toEqual({ error: 'Himalayas returned data that is not JSON.' });

		vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('{"jobs":"nope"}'));
		expect((await get('/api/feeds/himalayas')).status).toBe(502);

		vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('network down'));
		expect((await get('/api/feeds/himalayas')).status).toBe(502);
	});
});
