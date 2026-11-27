import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { collectionRunRepository } from '#entities/collection-run';
import { db } from '#shared/lib/database';
import { formatBytes, getStorageInfo, resetAllData } from './manage-data';

beforeEach(async () => {
	await db.delete();
	await db.open();
});
afterEach(() => vi.unstubAllGlobals());

function memoryStorage(entries: Record<string, string>): Storage {
	const map = new Map(Object.entries(entries));
	return {
		get length() {
			return map.size;
		},
		key: (index) => [...map.keys()][index] ?? null,
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => void map.set(key, value),
		removeItem: (key) => void map.delete(key),
		clear: () => map.clear()
	};
}

describe('data management', () => {
	it('should count stored records', async () => {
		await collectionRunRepository.create({
			status: 'COMPLETED',
			startedAt: '2026-11-27T10:00:00.000Z',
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
		const info = await getStorageInfo();
		expect(info.counts).toEqual({
			jobs: 0,
			applications: 0,
			resumes: 0,
			matchResults: 0,
			collectionRuns: 1
		});
	});

	it('should delete the database and only Job Finder keys', async () => {
		const storage = memoryStorage({
			'job-finder:ui-preferences': '{}',
			'job-finder:collection-settings': '{}',
			'other-app:token': 'keep'
		});
		vi.stubGlobal('localStorage', storage);
		await collectionRunRepository.create({
			status: 'FAILED',
			startedAt: '2026-11-27T10:00:00.000Z',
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

		await resetAllData();
		// The app reloads after a reset; here the empty database is reopened directly.
		await db.open();
		expect(await collectionRunRepository.count()).toBe(0);
		expect(storage.length).toBe(1);
		expect(storage.getItem('other-app:token')).toBe('keep');
	});

	it('should format byte sizes', () => {
		expect(formatBytes(512)).toBe('512 B');
		expect(formatBytes(1536)).toBe('1.5 KB');
		expect(formatBytes(12.4 * 1024 * 1024)).toBe('12.4 MB');
	});
});
