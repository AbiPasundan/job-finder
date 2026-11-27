import { afterEach, describe, expect, it, vi } from 'vitest';
import { htmlToText } from '../normalize';
import remoteOkFixture from './fixtures/remoteok.json?raw';
import wwrFixture from './fixtures/weworkremotely.rss?raw';
import { REMOTE_OK_API_URL, remoteOkAdapter } from './remoteok.adapter';
import { WE_WORK_REMOTELY_FEED_URL, weWorkRemotelyAdapter } from './weworkremotely.adapter';

const OPTIONS = { searchKeywords: [], locations: [] };

function respond(body: string, init?: ResponseInit) {
	return vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(body, init));
}

afterEach(() => vi.restoreAllMocks());

describe('htmlToText', () => {
	it('should keep text, drop markup and never run scripts', () => {
		const text = htmlToText(
			'<h2>Role</h2><p>Use <b>Svelte</b> &amp; Go.</p><script>window.x=1</script>'
		);
		expect(text).toContain('Role\nUse Svelte & Go.');
		expect((window as unknown as { x?: number }).x).toBeUndefined();
	});
});

describe('remoteOkAdapter', () => {
	it('should map valid listings and skip the legal notice and invalid ones', async () => {
		const fetchSpy = respond(remoteOkFixture);
		const result = await remoteOkAdapter.collect(OPTIONS);

		expect(fetchSpy).toHaveBeenCalledWith(
			REMOTE_OK_API_URL,
			expect.objectContaining({ credentials: 'omit' })
		);
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });
		expect(result.errors).toEqual([expect.objectContaining({ code: 'VALIDATION_ERROR' })]);

		const [senior, support] = result.jobs;
		expect(senior).toMatchObject({
			externalId: '1000001',
			title: 'Senior Svelte Developer',
			company: 'Acme Corp',
			location: { raw: 'Worldwide', isWorldwide: true },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			experienceLevel: 'SENIOR',
			salary: { min: 90000, max: 120000, currency: 'USD', period: 'YEAR', isEstimated: false },
			postedAt: '2026-11-26T13:00:26.000Z',
			applicationUrl: 'https://remoteOK.com/remote-jobs/remote-senior-svelte-developer-acme-1000001'
		});
		expect(senior.requirements.skills).toEqual(
			expect.arrayContaining(['Svelte', 'TypeScript', 'Node.js'])
		);
		expect(senior.descriptionText).not.toContain('<');
		expect(senior.rawData).not.toHaveProperty('description');

		// Missing optional fields stay unknown instead of being guessed.
		expect(support).toMatchObject({
			externalId: '1000002',
			location: { raw: 'US Only', country: 'United States', isWorldwide: false },
			employmentType: 'UNKNOWN',
			experienceLevel: 'UNKNOWN',
			salary: undefined,
			postedAt: undefined
		});
	});

	it('should complete with no jobs for an empty listing', async () => {
		respond('[{"legal":"…"}]');
		expect(await remoteOkAdapter.collect(OPTIONS)).toMatchObject({ status: 'COMPLETED', jobs: [] });
	});

	it('should reject a response that is not a JSON array', async () => {
		respond('<html>blocked</html>');
		await expect(remoteOkAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'INVALID_RESPONSE'
		});
		respond('{"error":"nope"}');
		await expect(remoteOkAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'INVALID_RESPONSE'
		});
	});

	it('should report an HTTP client error without retrying', async () => {
		const fetchSpy = respond('', { status: 404 });
		await expect(remoteOkAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'HTTP_ERROR',
			recoverable: false
		});
		expect(fetchSpy).toHaveBeenCalledTimes(1);
	});
});

describe('weWorkRemotelyAdapter', () => {
	it('should parse the feed and reject items without a company', async () => {
		const fetchSpy = respond(wwrFixture);
		const result = await weWorkRemotelyAdapter.collect(OPTIONS);

		expect(fetchSpy).toHaveBeenCalledWith(WE_WORK_REMOTELY_FEED_URL, expect.anything());
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics.jobsFound).toBe(3);

		const [frontend, designer] = result.jobs;
		expect(frontend).toMatchObject({
			externalId: 'https://weworkremotely.com/remote-jobs/initech-junior-frontend-engineer',
			title: 'Junior Frontend Engineer',
			company: 'Initech',
			location: { raw: 'Anywhere in the World', isWorldwide: true },
			employmentType: 'FULL_TIME',
			experienceLevel: 'JUNIOR',
			postedAt: '2026-11-27T13:00:39.000Z',
			expiresAt: '2026-12-27T13:00:29.000Z'
		});
		expect(frontend.requirements.skills).toEqual(['React', 'TypeScript']);
		expect(frontend.descriptionText).toContain('Build UIs with React.');
		expect(frontend.rawData).toMatchObject({ category: 'Front-End Programming' });

		expect(designer).toMatchObject({
			company: 'Umbrella',
			employmentType: 'CONTRACT',
			location: { country: 'United States' },
			description: ''
		});
	});

	it('should reject malformed XML', async () => {
		respond('<rss><channel><item></rss>');
		await expect(weWorkRemotelyAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'INVALID_RESPONSE'
		});
	});

	it('should complete with no jobs for an empty feed', async () => {
		respond('<?xml version="1.0"?><rss><channel><title>x</title></channel></rss>');
		expect(await weWorkRemotelyAdapter.collect(OPTIONS)).toMatchObject({
			status: 'COMPLETED',
			jobs: []
		});
	});
});
