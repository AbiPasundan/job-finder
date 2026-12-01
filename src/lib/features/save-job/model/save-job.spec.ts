import { beforeEach, describe, expect, it } from 'vitest';
import { jobRepository, type Job } from '#entities/job';
import { db } from '#shared/lib/database';
import { toggleSaved } from './save-job';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

async function createJob(status: Job['status']) {
	return jobRepository.create({
		title: 'Developer',
		company: 'Acme',
		description: '',
		location: {},
		workMode: 'REMOTE',
		employmentType: 'UNKNOWN',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: [], qualifications: [] },
		applicationUrl: 'https://jobs.example.com/1',
		status,
		isActive: true,
		firstCollectedAt: '2026-11-27T10:00:00.000Z',
		lastCollectedAt: '2026-11-27T10:00:00.000Z',
		sourceIds: [],
		sourceRecordIds: [],
		deduplicationKey: 'acme|developer|'
	});
}

describe('toggleSaved', () => {
	it('should save and unsave a job without deleting it', async () => {
		const saved = await toggleSaved(await createJob('NEW'));
		expect(saved.status).toBe('SAVED');
		expect((await toggleSaved(saved)).status).toBe('NEW');
		expect(await jobRepository.count()).toBe(1);
	});

	it('should never reset an application stage', async () => {
		const applied = await createJob('APPLIED');
		expect(await toggleSaved(applied)).toBe(applied);
		expect((await jobRepository.getById(applied.id))?.status).toBe('APPLIED');
	});
});
