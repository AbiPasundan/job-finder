import { beforeEach, describe, expect, it } from 'vitest';
import { jobRepository, jobSourceRecordRepository } from '#entities/job';
import { db } from '#shared/lib/database';
import { createDeduplicationKey, hashContent } from './deduplicate';
import { filterJobs } from './filter-jobs';
import { persistJobs } from './persist-jobs';
import { makeJobInput } from './test-jobs';

const REMOTE_OK = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a01';
const WWR = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a02';
const T1 = '2026-11-27T10:00:00.000Z';
const T2 = '2026-11-27T11:00:00.000Z';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

describe('createDeduplicationKey', () => {
	it('should ignore case, punctuation and company suffixes', () => {
		const a = createDeduplicationKey({
			company: 'Acme, Inc.',
			title: 'Front-end Developer',
			location: { isWorldwide: true }
		});
		const b = createDeduplicationKey({
			company: 'ACME',
			title: 'front end developer',
			location: { raw: 'Anywhere', isWorldwide: true }
		});
		expect(a).toBe(b);
		expect(a).toBe('acme|front end developer|worldwide');
		expect(hashContent({ a: 1 })).not.toBe(hashContent({ a: 2 }));
	});
});

describe('persistJobs', () => {
	it('should create a job with its source record', async () => {
		expect(await persistJobs(REMOTE_OK, [makeJobInput()], T1)).toEqual({
			created: 1,
			updated: 0,
			duplicates: 0
		});
		const [job] = await jobRepository.getAll();
		expect(job).toMatchObject({
			status: 'NEW',
			sourceIds: [REMOTE_OK],
			firstCollectedAt: T1,
			canonicalUrl: 'https://jobs.example.com/ext-1'
		});
		const [record] = await jobSourceRecordRepository.listByJob(job.id);
		expect(job.sourceRecordIds).toEqual([record.id]);
		expect(record).toMatchObject({ externalId: 'ext-1', sourceId: REMOTE_OK, collectedAt: T1 });
	});

	it('should treat the same external ID as the same job and keep user status', async () => {
		await persistJobs(REMOTE_OK, [makeJobInput()], T1);
		const [job] = await jobRepository.getAll();
		await jobRepository.update(job.id, { status: 'APPLIED' });

		expect(await persistJobs(REMOTE_OK, [makeJobInput()], T2)).toMatchObject({ duplicates: 1 });
		expect(
			await persistJobs(REMOTE_OK, [makeJobInput({ title: 'Senior Frontend Developer' })], T2)
		).toMatchObject({ updated: 1 });

		const [reloaded] = await jobRepository.getAll();
		expect(await jobRepository.count()).toBe(1);
		expect(reloaded).toMatchObject({
			status: 'APPLIED',
			title: 'Senior Frontend Developer',
			firstCollectedAt: T1,
			lastCollectedAt: T2
		});
	});

	it('should link another source with the same canonical URL to the existing job', async () => {
		await persistJobs(REMOTE_OK, [makeJobInput()], T1);
		const fromWwr = makeJobInput({
			externalId: 'wwr-9',
			applicationUrl: 'https://jobs.example.com/ext-1/?utm_source=wwr',
			sourceUrl: 'https://weworkremotely.com/remote-jobs/acme',
			title: 'A differently worded title'
		});
		expect(await persistJobs(WWR, [fromWwr], T2)).toMatchObject({ duplicates: 1 });

		const [job] = await jobRepository.getAll();
		expect(job.sourceIds).toEqual([REMOTE_OK, WWR]);
		expect(job.sourceRecordIds).toHaveLength(2);
		// The merge links the source; it does not overwrite the first source's data.
		expect(job.title).toBe('Frontend Developer');
	});

	it('should merge identical company, title and location only across sources', async () => {
		await persistJobs(REMOTE_OK, [makeJobInput()], T1);
		const sameOpening = {
			applicationUrl: 'https://other.example.com/a',
			sourceUrl: 'https://other.example.com/a'
		};

		await persistJobs(WWR, [makeJobInput({ externalId: 'wwr-1', ...sameOpening })], T2);
		expect(await jobRepository.count()).toBe(1);

		// A second posting with the same title in the same source is a separate job.
		await persistJobs(
			REMOTE_OK,
			[makeJobInput({ externalId: 'ext-2', applicationUrl: 'https://jobs.example.com/ext-2' })],
			T2
		);
		expect(await jobRepository.count()).toBe(2);
	});

	it('should not merge similar jobs without a location', async () => {
		const noLocation = { location: {} };
		await persistJobs(REMOTE_OK, [makeJobInput(noLocation)], T1);
		await persistJobs(
			WWR,
			[
				makeJobInput({
					...noLocation,
					externalId: 'wwr-1',
					applicationUrl: 'https://other.example.com/b',
					sourceUrl: 'https://other.example.com/b'
				})
			],
			T2
		);
		expect(await jobRepository.count()).toBe(2);
	});

	it('should deduplicate repeated listings within one batch', async () => {
		expect(await persistJobs(REMOTE_OK, [makeJobInput(), makeJobInput()], T1)).toEqual({
			created: 1,
			updated: 0,
			duplicates: 1
		});
	});
});

describe('filterJobs', () => {
	const jobs = [
		makeJobInput({ externalId: 'a', title: 'Svelte Developer' }),
		makeJobInput({
			externalId: 'b',
			title: 'Accountant',
			descriptionText: 'Ledgers',
			requirements: { skills: [], qualifications: [] },
			location: { raw: 'UK Only', country: 'United Kingdom', isWorldwide: false }
		})
	];

	it('should keep everything without keywords, locations or limit', () => {
		expect(filterJobs(jobs, { searchKeywords: [], locations: [] })).toHaveLength(2);
	});

	it('should match keywords case-insensitively and apply the limit', () => {
		expect(
			filterJobs(jobs, { searchKeywords: ['SVELTE'], locations: [] }).map((j) => j.externalId)
		).toEqual(['a']);
		expect(filterJobs(jobs, { searchKeywords: [], locations: [], maxResults: 1 })).toHaveLength(1);
	});

	it('should treat worldwide listings as open in every location', () => {
		expect(
			filterJobs(jobs, { searchKeywords: [], locations: ['indonesia'] }).map((j) => j.externalId)
		).toEqual(['a']);
		expect(filterJobs(jobs, { searchKeywords: [], locations: ['united kingdom'] })).toHaveLength(2);
	});
});
