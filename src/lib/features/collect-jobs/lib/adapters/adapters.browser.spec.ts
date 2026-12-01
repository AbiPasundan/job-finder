import { afterEach, describe, expect, it, vi } from 'vitest';
import { htmlToText } from '../normalize';
import { ARBEITNOW_API_URL, arbeitnowAdapter, mapArbeitnowEmployment } from './arbeitnow.adapter';
import arbeitnowFixture from './fixtures/arbeitnow.json?raw';
import himalayasFixture from './fixtures/himalayas.json?raw';
import jobicyFixture from './fixtures/jobicy.json?raw';
import remoteOkFixture from './fixtures/remoteok.json?raw';
import remotiveFixture from './fixtures/remotive.json?raw';
import { HIMALAYAS_RELAY_URL, himalayasAdapter } from './himalayas.adapter';
import { JOBICY_API_URL, jobicyAdapter } from './jobicy.adapter';
import wwrFixture from './fixtures/weworkremotely.rss?raw';
import { REMOTE_OK_API_URL, remoteOkAdapter } from './remoteok.adapter';
import { parseRemotiveSalary, REMOTIVE_API_URL, remotiveAdapter } from './remotive.adapter';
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
		expect(text).toBe('Role\nUse Svelte & Go.');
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

describe('jobicyAdapter', () => {
	it('should map listings, keep the Jobicy link and reject invalid ones', async () => {
		const fetchSpy = respond(jobicyFixture);
		const result = await jobicyAdapter.collect(OPTIONS);

		expect(fetchSpy).toHaveBeenCalledWith(
			JOBICY_API_URL,
			expect.objectContaining({ credentials: 'omit' })
		);
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });

		const [svelte, support] = result.jobs;
		expect(svelte).toMatchObject({
			externalId: '200001',
			title: 'Svelte Engineer',
			company: 'Acme Corp',
			location: { raw: 'Anywhere', isWorldwide: true },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			// The source's level wins over the title.
			experienceLevel: 'SENIOR',
			salary: { min: 80000, max: 113000, currency: 'USD', period: 'YEAR' },
			applicationUrl: 'https://jobicy.com/jobs/200001-senior-svelte-engineer',
			postedAt: '2026-11-30T17:16:48.000Z',
			expiresAt: '2026-12-30T23:59:59.000Z'
		});
		expect(svelte.requirements.skills).toEqual(expect.arrayContaining(['Svelte', 'TypeScript']));
		expect(svelte.rawData).not.toHaveProperty('jobDescription');

		expect(support).toMatchObject({
			location: { country: 'United States' },
			employmentType: 'PART_TIME',
			// "Any" falls back to the title.
			experienceLevel: 'JUNIOR',
			// A reversed range is dropped, not the listing.
			salary: undefined,
			expiresAt: undefined
		});
	});

	it('should reject a response without a job list', async () => {
		respond('{"success":false}');
		await expect(jobicyAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'INVALID_RESPONSE'
		});
	});
});

describe('arbeitnowAdapter', () => {
	it('should map listings without guessing country or work mode', async () => {
		const fetchSpy = respond(arbeitnowFixture);
		const result = await arbeitnowAdapter.collect(OPTIONS);

		expect(fetchSpy).toHaveBeenCalledWith(ARBEITNOW_API_URL, expect.anything());
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics.jobsFound).toBe(3);

		const [backend, student] = result.jobs;
		expect(backend).toMatchObject({
			externalId: 'backend-developer-berlin-100001',
			title: 'Senior Backend Developer (m/w/d)',
			company: 'Initech',
			location: { raw: 'Berlin' },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			experienceLevel: 'SENIOR',
			postedAt: new Date(1796081441 * 1000).toISOString()
		});
		expect(backend.location.country).toBeUndefined();
		expect(backend.requirements.skills).toEqual(expect.arrayContaining(['Go', 'PostgreSQL']));

		expect(student).toMatchObject({ workMode: 'UNKNOWN', employmentType: 'TEMPORARY' });
	});

	it('should map English, German and French job types without misreading permanent jobs', () => {
		expect(mapArbeitnowEmployment(['Indefinite contract (unbefristeter arbeitsvertrag)'])).toBe(
			'UNKNOWN'
		);
		expect(mapArbeitnowEmployment(['Fixed-term contract (befristeter arbeitsvertrag)'])).toBe(
			'TEMPORARY'
		);
		expect(mapArbeitnowEmployment(['Internship contract (convention de stage)'])).toBe(
			'INTERNSHIP'
		);
		expect(
			mapArbeitnowEmployment([
				'Freelancer / independent contractor (freiberufler / selbstständiger)'
			])
		).toBe('FREELANCE');
		expect(mapArbeitnowEmployment(['Minijob / marginal employment (minijob)'])).toBe('PART_TIME');
		expect(mapArbeitnowEmployment(['Contract'])).toBe('CONTRACT');
		expect(mapArbeitnowEmployment(['Mid-senior'])).toBe('UNKNOWN');
	});
});

describe('remotiveAdapter', () => {
	it('should map listings, use tags as skills and request once without retrying', async () => {
		const fetchSpy = respond(remotiveFixture);
		const result = await remotiveAdapter.collect(OPTIONS);

		expect(fetchSpy).toHaveBeenCalledWith(REMOTIVE_API_URL, expect.anything());
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics.jobsFound).toBe(3);

		const [frontend, sales] = result.jobs;
		expect(frontend).toMatchObject({
			externalId: '300001',
			company: 'Acme Corp',
			location: { raw: 'Worldwide', isWorldwide: true },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			salary: { min: 57000, max: 67000, currency: 'USD', period: 'UNKNOWN' },
			applicationUrl: 'https://remotive.com/remote-jobs/software-dev/frontend-engineer-300001',
			postedAt: '2026-11-25T11:26:35.000Z'
		});
		expect(frontend.requirements.skills).toEqual(
			expect.arrayContaining(['React', 'TypeScript', 'CSS'])
		);
		expect(sales).toMatchObject({ employmentType: 'CONTRACT', salary: undefined });
		expect(sales.rawData).toMatchObject({ salary: 'OTE $25k - $35k' });
	});

	it('should not retry a failed request', async () => {
		const fetchSpy = respond('', { status: 503 });
		await expect(remotiveAdapter.collect(OPTIONS)).rejects.toMatchObject({ code: 'HTTP_ERROR' });
		expect(fetchSpy).toHaveBeenCalledTimes(1);
	});

	it('should parse only unambiguous salaries', () => {
		expect(parseRemotiveSalary('$14/hour')).toMatchObject({ min: 14, period: 'HOUR' });
		expect(parseRemotiveSalary('$50-$75 /hour')).toMatchObject({ min: 50, max: 75 });
		expect(parseRemotiveSalary('$120,000 - $150,000/year')).toMatchObject({
			min: 120000,
			max: 150000,
			period: 'YEAR'
		});
		for (const text of ['', '$35,3k- $52k', 'OTE $25k - $35k', '€50k', '$90k - $60k']) {
			expect(parseRemotiveSalary(text)).toBeUndefined();
		}
	});
});

describe('himalayasAdapter', () => {
	it('should read the relay, keep the apply link unchanged and link the Himalayas page', async () => {
		const fetchSpy = respond(himalayasFixture);
		const result = await himalayasAdapter.collect(OPTIONS);

		// Same origin: the relay, never himalayas.app directly.
		expect(fetchSpy).toHaveBeenCalledWith(HIMALAYAS_RELAY_URL, expect.anything());
		expect(result.status).toBe('PARTIAL');
		expect(result.statistics).toEqual({ jobsFound: 3, jobsAccepted: 2, duplicatesDetected: 0 });

		const [svelte, analyst] = result.jobs;
		expect(svelte).toMatchObject({
			externalId: 'https://himalayas.app/companies/acme/jobs/svelte-platform-engineer',
			title: 'Svelte Platform Engineer',
			company: 'Acme Corp',
			location: { raw: 'Worldwide', isWorldwide: true },
			workMode: 'REMOTE',
			employmentType: 'FULL_TIME',
			experienceLevel: 'MID_LEVEL',
			salary: { min: 120000, max: 150000, currency: 'USD', period: 'YEAR' },
			applicationUrl:
				'https://himalayas.app/companies/acme/jobs/svelte-platform-engineer?utm_source=himalayas&utm_medium=api',
			sourceUrl: 'https://himalayas.app/companies/acme/jobs/svelte-platform-engineer',
			postedAt: new Date(1796086654 * 1000).toISOString(),
			expiresAt: new Date(1801270653 * 1000).toISOString()
		});
		expect(svelte.requirements.skills).toEqual(expect.arrayContaining(['Svelte', 'TypeScript']));
		expect(svelte.rawData).not.toHaveProperty('description');

		expect(analyst).toMatchObject({
			location: { raw: 'Germany', country: 'Germany', isWorldwide: false },
			employmentType: 'CONTRACT',
			// "Manager" is not a seniority word; the title has none either.
			experienceLevel: 'UNKNOWN',
			salary: undefined
		});
	});

	it('should report relay errors as source failures', async () => {
		respond('{"error":"Himalayas is rate limiting requests."}', { status: 429 });
		await expect(himalayasAdapter.collect(OPTIONS)).rejects.toMatchObject({
			code: 'RATE_LIMITED'
		});
	});
});
