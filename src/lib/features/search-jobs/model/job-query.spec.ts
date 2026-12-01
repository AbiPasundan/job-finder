import { beforeEach, describe, expect, it } from 'vitest';
import { jobRepository, type Job } from '#entities/job';
import type { EntityInput } from '#shared/lib/database';
import { db } from '#shared/lib/database';
import {
	DEFAULT_JOB_QUERY,
	isFiltered,
	matchesJobQuery,
	parseJobQuery,
	searchJobs,
	serializeJobQuery,
	yearlyUsdSalary,
	type JobQuery
} from './job-query';

const SOURCE_A = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a0a';
const SOURCE_B = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a0b';
const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

function makeJob(overrides: Partial<EntityInput<Job>> = {}): EntityInput<Job> {
	return {
		title: 'Frontend Developer',
		company: 'Acme',
		description: '',
		descriptionText: 'Build interfaces.',
		location: { raw: 'Worldwide', isWorldwide: true },
		workMode: 'REMOTE',
		employmentType: 'FULL_TIME',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: ['Svelte'], qualifications: [] },
		applicationUrl: 'https://jobs.example.com/1',
		status: 'NEW',
		isActive: true,
		firstCollectedAt: daysAgo(1),
		lastCollectedAt: daysAgo(1),
		postedAt: daysAgo(1),
		sourceIds: [SOURCE_A],
		sourceRecordIds: [],
		deduplicationKey: 'acme|frontend developer|worldwide',
		...overrides
	};
}

const asJob = (input: EntityInput<Job>) =>
	({ ...input, id: 'x', createdAt: daysAgo(1), updatedAt: daysAgo(1) }) as Job;
const query = (changes: Partial<JobQuery>): JobQuery => ({ ...DEFAULT_JOB_QUERY, ...changes });
const matches = (overrides: Partial<EntityInput<Job>>, changes: Partial<JobQuery>) =>
	matchesJobQuery(asJob(makeJob(overrides)), query(changes), NOW);

describe('URL state', () => {
	it('should round-trip a query and leave defaults out of the URL', () => {
		const full = query({
			q: 'svelte',
			sources: [SOURCE_A],
			location: 'Europe',
			country: 'Germany',
			workModes: ['REMOTE', 'HYBRID'],
			employmentTypes: ['CONTRACT'],
			statuses: ['SAVED'],
			minSalary: 50000,
			postedWithin: '7',
			showExpired: true,
			matchRoles: false,
			sort: 'salary'
		});
		expect(parseJobQuery(serializeJobQuery(full))).toEqual(full);
		expect(serializeJobQuery(DEFAULT_JOB_QUERY).toString()).toBe('');
	});

	it('should ignore invalid values', () => {
		const parsed = parseJobQuery(
			new URLSearchParams('workModes=SPACE&sort=random&posted=2&minSalary=-5&statuses=SAVED')
		);
		expect(parsed).toEqual(query({ statuses: ['SAVED'] }));
	});

	it('should not count sorting as filtering', () => {
		expect(isFiltered(query({ sort: 'oldest' }))).toBe(false);
		expect(isFiltered(query({ q: 'x' }))).toBe(true);
	});
});

describe('matchesJobQuery', () => {
	it('should require every search word across title, company, description and skills', () => {
		expect(matches({}, { q: 'frontend' })).toBe(true);
		expect(matches({}, { q: 'ACME' })).toBe(true);
		expect(matches({}, { q: 'interfaces' })).toBe(true);
		expect(matches({}, { q: 'svelte acme' })).toBe(true);
		expect(matches({}, { q: 'svelte react' })).toBe(false);
	});

	it('should filter by source, work mode, employment type and status', () => {
		expect(matches({}, { sources: [SOURCE_B] })).toBe(false);
		expect(matches({ sourceIds: [SOURCE_A, SOURCE_B] }, { sources: [SOURCE_B] })).toBe(true);
		expect(matches({}, { workModes: ['ONSITE'] })).toBe(false);
		expect(matches({}, { employmentTypes: ['FULL_TIME', 'CONTRACT'] })).toBe(true);
		expect(matches({ status: 'SAVED' }, { statuses: ['SAVED'] })).toBe(true);
		expect(matches({}, { statuses: ['SAVED'] })).toBe(false);
	});

	it('should match locations by text and treat worldwide jobs as open everywhere', () => {
		const uk = { location: { raw: 'UK Only', country: 'United Kingdom', isWorldwide: false } };
		expect(matches(uk, { location: 'uk' })).toBe(true);
		expect(matches(uk, { location: 'europe' })).toBe(false);
		expect(matches(uk, { country: 'United Kingdom' })).toBe(true);
		expect(matches({}, { country: 'United Kingdom' })).toBe(false);
		expect(matches({}, { location: 'worldwide' })).toBe(true);
		expect(matches({}, { location: 'europe' })).toBe(true);
	});

	it('should compare salaries as yearly USD and exclude listings without one', () => {
		const hourly = { min: 50, period: 'HOUR' as const, isEstimated: false, currency: 'USD' };
		expect(yearlyUsdSalary(hourly)).toBe(104000);
		expect(yearlyUsdSalary({ ...hourly, currency: 'EUR' })).toBeUndefined();
		expect(matches({ salary: hourly }, { minSalary: 100000 })).toBe(true);
		expect(matches({ salary: hourly }, { minSalary: 110000 })).toBe(false);
		expect(matches({}, { minSalary: 1 })).toBe(false);
	});

	it('should filter by publication date, falling back to the collection date', () => {
		expect(matches({ postedAt: daysAgo(3) }, { postedWithin: '1' })).toBe(false);
		expect(matches({ postedAt: daysAgo(3) }, { postedWithin: '7' })).toBe(true);
		expect(
			matches({ postedAt: undefined, firstCollectedAt: daysAgo(0.5) }, { postedWithin: '1' })
		).toBe(true);
	});

	it('should hide expired jobs unless asked, but never ones the user acted on', () => {
		const expired = { expiresAt: daysAgo(1) };
		expect(matches(expired, {})).toBe(false);
		expect(matches(expired, { showExpired: true })).toBe(true);
		expect(matches({ expiresAt: daysAgo(-1) }, {})).toBe(true);
		for (const status of ['SAVED', 'APPLIED', 'INTERVIEW', 'NOT_INTERESTED'] as const) {
			expect(matches({ ...expired, status }, {})).toBe(true);
		}
	});

	it('should show only jobs that fit the user by default, and every job when turned off', () => {
		const sales = asJob(makeJob({ title: 'Account Executive' }));
		const frontend = asJob(makeJob({ title: 'Senior Front-End Engineer' }));
		const fit = { targetRoles: ['Frontend Developer'] };
		expect(DEFAULT_JOB_QUERY.matchRoles).toBe(true);
		expect(matchesJobQuery(frontend, query({}), NOW, fit)).toBe(true);
		expect(matchesJobQuery(sales, query({}), NOW, fit)).toBe(false);
		expect(matchesJobQuery(sales, query({ matchRoles: false }), NOW, fit)).toBe(true);
		// Jobs the user acted on stay visible.
		expect(matchesJobQuery({ ...sales, status: 'SAVED' }, query({}), NOW, fit)).toBe(true);
		// Without target roles, titles are not compared.
		expect(matchesJobQuery(sales, query({}), NOW, {})).toBe(true);
	});

	it('should hide jobs a preference excludes', () => {
		const job = asJob(makeJob({ title: 'Frontend Developer' }));
		const excludedJobIds = new Set([job.id]);
		expect(matchesJobQuery(job, query({}), NOW, { excludedJobIds })).toBe(false);
		expect(matchesJobQuery(job, query({ matchRoles: false }), NOW, { excludedJobIds })).toBe(true);
	});

	it('should combine filters', () => {
		const changes = { q: 'svelte', workModes: ['REMOTE' as const], sources: [SOURCE_A] };
		expect(matches({}, changes)).toBe(true);
		expect(matches({ workMode: 'HYBRID' }, changes)).toBe(false);
	});
});

describe('searchJobs', () => {
	beforeEach(async () => {
		await db.delete();
		await db.open();
	});

	async function seed() {
		const old = await jobRepository.create(
			makeJob({ title: 'Old', postedAt: daysAgo(10), firstCollectedAt: daysAgo(1) })
		);
		const fresh = await jobRepository.create(
			makeJob({
				title: 'Fresh',
				postedAt: daysAgo(1),
				firstCollectedAt: daysAgo(5),
				salary: { min: 90000, max: 120000, currency: 'USD', period: 'YEAR', isEstimated: false },
				location: { raw: 'Germany Only', country: 'Germany', isWorldwide: false }
			})
		);
		const undated = await jobRepository.create(
			makeJob({ title: 'Undated', postedAt: undefined, firstCollectedAt: daysAgo(3) })
		);
		return { old, fresh, undated };
	}

	it('should sort by publication date, collection date, salary and score', async () => {
		const { old, fresh, undated } = await seed();
		const order = async (changes: Partial<JobQuery>, scores?: Map<string, number>) =>
			(await searchJobs(query(changes), scores)).ids;

		expect(await order({})).toEqual([fresh.id, undated.id, old.id]);
		expect(await order({ sort: 'oldest' })).toEqual([old.id, undated.id, fresh.id]);
		expect(await order({ sort: 'collected' })).toEqual([old.id, undated.id, fresh.id]);
		// Jobs without a comparable salary or score follow, newest first.
		expect(await order({ sort: 'salary' })).toEqual([fresh.id, undated.id, old.id]);
		expect(await order({ sort: 'match' }, new Map([[old.id, 80]]))).toEqual([
			old.id,
			fresh.id,
			undated.id
		]);
	});

	it('should return matching ids and the countries of the whole collection', async () => {
		const { fresh } = await seed();
		expect(await searchJobs(query({ q: 'fresh' }))).toEqual({
			ids: [fresh.id],
			countries: ['Germany']
		});
		expect((await searchJobs(query({ q: 'nothing like this' }))).ids).toEqual([]);
	});
});
