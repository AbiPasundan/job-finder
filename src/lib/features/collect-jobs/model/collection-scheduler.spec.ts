import { beforeEach, describe, expect, it } from 'vitest';
import { collectionRunRepository } from '#entities/collection-run';
import { jobSourceRepository } from '#entities/job-source';
import { db } from '#shared/lib/database';
import { isCollectionDue } from './collection-scheduler';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

async function runStartedAt(startedAt: string) {
	await collectionRunRepository.create({
		status: 'COMPLETED',
		startedAt,
		sourceIds: [],
		statistics: {
			totalSources: 0,
			successfulSources: 0,
			failedSources: 0,
			jobsFound: 0,
			jobsCreated: 0,
			jobsUpdated: 0,
			duplicatesSkipped: 0
		},
		errors: []
	});
}

describe('isCollectionDue', () => {
	const now = Date.parse('2026-11-27T12:00:00.000Z');

	it('should be due when nothing was collected yet', async () => {
		expect(await isCollectionDue(now)).toBe(true);
	});

	it('should wait for the default 30-minute interval since the last run', async () => {
		await runStartedAt('2026-11-27T11:45:00.000Z');
		expect(await isCollectionDue(now)).toBe(false);
		expect(await isCollectionDue(now + 15 * 60_000)).toBe(true);
	});

	it('should not be due while every enabled source is inside its minimum interval', async () => {
		const sources = await jobSourceRepository.ensureDefaults();
		const later = new Date(now + 60 * 60_000).toISOString();
		for (const source of sources.filter((source) => source.isEnabled)) {
			await jobSourceRepository.update(source.id, { nextCollectionAt: later });
		}
		expect(await isCollectionDue(now)).toBe(false);
		expect(await isCollectionDue(now + 60 * 60_000)).toBe(true);
	});
});
