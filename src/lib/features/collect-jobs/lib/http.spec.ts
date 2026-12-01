import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchText } from './http';

const URL = 'https://example.com/feed';
const FAST = { baseDelayMs: 1, retries: 2 };

const mockFetch = () => vi.spyOn(globalThis, 'fetch');

afterEach(() => vi.restoreAllMocks());

describe('fetchText', () => {
	it('should return the body without sending cookies', async () => {
		const spy = mockFetch().mockResolvedValue(new Response('ok'));
		expect(await fetchText(URL, 'Feed', FAST)).toBe('ok');
		expect(spy).toHaveBeenCalledWith(URL, expect.objectContaining({ credentials: 'omit' }));
	});

	it('should retry server errors with backoff', async () => {
		const spy = mockFetch()
			.mockResolvedValueOnce(new Response('', { status: 503 }))
			.mockResolvedValueOnce(new Response('ok'));
		expect(await fetchText(URL, 'Feed', FAST)).toBe('ok');
		expect(spy).toHaveBeenCalledTimes(2);
	});

	it('should stop after the allowed retries for network errors', async () => {
		const spy = mockFetch().mockRejectedValue(new TypeError('Failed to fetch'));
		await expect(fetchText(URL, 'Feed', FAST)).rejects.toMatchObject({
			code: 'NETWORK_ERROR',
			recoverable: true
		});
		expect(spy).toHaveBeenCalledTimes(3);
	});

	it('should not retry client errors or denied access', async () => {
		const spy = mockFetch().mockResolvedValue(new Response('', { status: 403 }));
		await expect(fetchText(URL, 'Feed', FAST)).rejects.toMatchObject({
			code: 'PERMISSION_DENIED',
			recoverable: false
		});
		expect(spy).toHaveBeenCalledTimes(1);
	});

	it('should honour Retry-After and give up when it is too long', async () => {
		const spy = mockFetch()
			.mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '0' } }))
			.mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '3600' } }));
		await expect(fetchText(URL, 'Feed', FAST)).rejects.toMatchObject({ code: 'RATE_LIMITED' });
		expect(spy).toHaveBeenCalledTimes(2);
	});

	it('should time out a request that does not answer', async () => {
		mockFetch().mockImplementation(
			(_url, init) =>
				new Promise((_resolve, reject) =>
					init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
				)
		);
		await expect(
			fetchText(URL, 'Feed', { ...FAST, retries: 0, timeoutMs: 10 })
		).rejects.toMatchObject({
			code: 'TIMEOUT'
		});
	});

	it('should report cancellation without retrying', async () => {
		const controller = new AbortController();
		controller.abort();
		const spy = mockFetch().mockRejectedValue(new DOMException('Aborted', 'AbortError'));
		await expect(
			fetchText(URL, 'Feed', { ...FAST, signal: controller.signal })
		).rejects.toMatchObject({
			code: 'CANCELLED'
		});
		expect(spy).toHaveBeenCalledTimes(1);
	});
});
