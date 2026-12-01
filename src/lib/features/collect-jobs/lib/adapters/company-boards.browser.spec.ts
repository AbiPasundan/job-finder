import { afterEach, describe, expect, it, vi } from 'vitest';
import { ashbyAdapter } from './ashby.adapter';
import ashbyFixture from './fixtures/ashby.json?raw';
import greenhouseFixture from './fixtures/greenhouse.json?raw';
import leverFixture from './fixtures/lever.json?raw';
import { greenhouseAdapter } from './greenhouse.adapter';
import { leverAdapter } from './lever.adapter';

const ACME = { token: 'acme', name: 'Acme Inc' };
const options = (companies = [ACME]) => ({ searchKeywords: [], locations: [], companies });

afterEach(() => vi.restoreAllMocks());

describe('greenhouseAdapter', () => {
	it('should map jobs, unescape the description and never run its scripts', async () => {
		const fetchSpy = vi
			.spyOn(globalThis, 'fetch')
			.mockResolvedValue(new Response(greenhouseFixture));
		const result = await greenhouseAdapter.collect(options());

		expect(fetchSpy).toHaveBeenCalledWith(
			'https://boards-api.greenhouse.io/v1/boards/acme/jobs?content=true',
			expect.objectContaining({ credentials: 'omit' })
		);
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });
		expect(result.errors[0].message).toMatch(/^Acme Inc: 1 of 3/);

		const [frontend, office] = result.jobs;
		expect(frontend).toMatchObject({
			externalId: '1001',
			title: 'Senior Frontend Engineer (Svelte)',
			company: 'Acme',
			location: { raw: 'Remote, Asia' },
			workMode: 'REMOTE',
			employmentType: 'UNKNOWN',
			experienceLevel: 'SENIOR',
			applicationUrl: 'https://job-boards.greenhouse.io/acme/jobs/1001',
			postedAt: '2026-11-23T22:02:31.000Z'
		});
		expect(frontend.description).toContain('<b>Svelte</b>');
		expect(frontend.descriptionText).toBe('Build our UI with Svelte and TypeScript.');
		expect(frontend.requirements.skills).toEqual(expect.arrayContaining(['Svelte', 'TypeScript']));
		expect((window as unknown as { y?: number }).y).toBeUndefined();
		expect(frontend.rawData).not.toHaveProperty('content');

		// No company name in the listing: the user's name for the board is used.
		expect(office).toMatchObject({
			company: 'Acme Inc',
			location: { raw: 'Jakarta, Indonesia' },
			workMode: 'UNKNOWN',
			postedAt: '2026-11-20T10:00:00.000Z'
		});
	});
});

describe('leverAdapter', () => {
	it('should map postings to the Lever-hosted page', async () => {
		const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(leverFixture));
		const result = await leverAdapter.collect(options());

		expect(fetchSpy).toHaveBeenCalledWith(
			'https://api.lever.co/v0/postings/acme?mode=json',
			expect.anything()
		);
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });
		const [backend, sales] = result.jobs;
		expect(backend).toMatchObject({
			company: 'Acme Inc',
			location: { raw: 'Remote - US' },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			salary: { min: 120000, max: 150000, currency: 'USD', period: 'YEAR', isEstimated: false },
			applicationUrl: 'https://jobs.lever.co/acme/2a55d6c9-0000-0000-0000-000000000001',
			postedAt: new Date(1792767640768).toISOString()
		});
		expect(backend.descriptionText).toContain("What You'll Do");
		expect(backend.descriptionText).toContain('Design APIs');
		expect(backend.requirements.skills).toEqual(expect.arrayContaining(['Go', 'PostgreSQL']));
		expect(backend.rawData).not.toHaveProperty('description');
		// "Permanent" names no schedule; it is not guessed to be full-time.
		expect(sales).toMatchObject({
			workMode: 'HYBRID',
			employmentType: 'UNKNOWN',
			salary: undefined
		});
	});

	it('should report a non-array response as invalid', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"ok":false}'));
		const result = await leverAdapter.collect(options());
		expect(result).toMatchObject({ status: 'FAILED', errors: [{ code: 'INVALID_RESPONSE' }] });
	});
});

describe('ashbyAdapter', () => {
	it('should map listed postings with salary only when Ashby may show it', async () => {
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(ashbyFixture));
		const result = await ashbyAdapter.collect(options());

		// The unlisted posting is skipped (D29).
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });
		expect(result.jobs.map((job) => job.title)).not.toContain('Hidden role');
		const [engineer, intern] = result.jobs;
		expect(engineer).toMatchObject({
			title: 'Software Engineer, Security',
			company: 'Acme Inc',
			location: { raw: 'New York, NY (HQ); Remote (Canada)' },
			workMode: 'HYBRID',
			employmentType: 'FULL_TIME',
			salary: { min: 211400, max: 290600, currency: 'USD', period: 'YEAR' },
			applicationUrl: 'https://jobs.ashbyhq.com/acme/34413f8d-0000-0000-0000-000000000001',
			postedAt: '2026-04-07T17:12:35.753Z'
		});
		expect(engineer.requirements.skills).toEqual(expect.arrayContaining(['Python', 'Kubernetes']));
		expect(intern).toMatchObject({
			workMode: 'REMOTE',
			employmentType: 'INTERNSHIP',
			salary: undefined
		});
	});
});

describe('collectCompanyBoards', () => {
	const GOOD = { token: 'good', name: 'Good Co' };
	const BAD = { token: 'bad', name: 'Bad Co' };
	const LATER = { token: 'later', name: 'Later Co' };

	function route(responses: Record<string, () => Response>) {
		return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
			const token = String(input).split('/boards/')[1].split('/')[0];
			return responses[token]();
		});
	}

	it('should collect companies one at a time and isolate a failing one', async () => {
		const fetchSpy = route({
			good: () => new Response(greenhouseFixture),
			bad: () => new Response('Not found', { status: 404 }),
			later: () => new Response('{"jobs":[]}')
		});
		const result = await greenhouseAdapter.collect(options([BAD, GOOD, LATER]));

		expect(fetchSpy.mock.calls.map(([url]) => String(url).split('/')[5])).toEqual([
			'bad',
			'good',
			'later'
		]);
		expect(result.status).toBe('PARTIAL');
		expect(result.jobs).toHaveLength(2);
		expect(result.errors).toContainEqual(
			expect.objectContaining({ code: 'HTTP_ERROR', message: expect.stringContaining('Bad Co') })
		);
	});

	it('should fail only when every company fails', async () => {
		route({ bad: () => new Response('', { status: 404 }) });
		const result = await greenhouseAdapter.collect(options([BAD]));
		expect(result.status).toBe('FAILED');
	});

	it('should stop the source for this run on a 429', async () => {
		const fetchSpy = route({
			good: () => new Response('', { status: 429, headers: { 'Retry-After': '600' } }),
			later: () => new Response('{"jobs":[]}')
		});
		const result = await greenhouseAdapter.collect(options([GOOD, LATER]));

		expect(fetchSpy).toHaveBeenCalledTimes(1);
		expect(result.status).toBe('FAILED');
		expect(result.errors.map((error) => error.code)).toEqual(['RATE_LIMITED', 'RATE_LIMITED']);
		expect(result.errors[1].message).toContain('Later Co');
	});

	it('should stop when the collection is cancelled', async () => {
		const controller = new AbortController();
		controller.abort();
		route({ good: () => new Response('{"jobs":[]}') });
		await expect(
			greenhouseAdapter.collect({ ...options([GOOD]), signal: controller.signal })
		).rejects.toMatchObject({ code: 'CANCELLED' });
	});

	it('should collect nothing without companies', async () => {
		const fetchSpy = route({});
		expect(await greenhouseAdapter.collect(options([]))).toMatchObject({
			status: 'COMPLETED',
			jobs: []
		});
		expect(fetchSpy).not.toHaveBeenCalled();
	});
});
