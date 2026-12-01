import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '#shared/lib/database';
import { JOB_SOURCE_SLUGS } from '../model/job-source.schema';
import { jobSourceRepository } from './job-source.repository';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

describe('jobSourceRepository.ensureDefaults', () => {
	it('should create every source once, with only the supported ones enabled', async () => {
		const sources = await jobSourceRepository.ensureDefaults();

		expect(sources.map((source) => source.slug)).toEqual([...JOB_SOURCE_SLUGS]);
		const enabled = sources.filter((source) => source.isEnabled).map((source) => source.slug);
		// Arbeitnow is supported but off by default (TASKS.md D20).
		expect(enabled.sort()).toEqual([
			'himalayas',
			'jobicy',
			'remoteok',
			'remotive',
			'weworkremotely'
		]);
		expect(sources.find((source) => source.slug === 'arbeitnow')?.status).toBe('PAUSED');
		expect(sources.find((source) => source.slug === 'linkedin')?.status).toBe('UNAVAILABLE');

		await jobSourceRepository.ensureDefaults();
		expect(await jobSourceRepository.count()).toBe(JOB_SOURCE_SLUGS.length);
	});

	it('should keep existing user configuration', async () => {
		const [first] = await jobSourceRepository.ensureDefaults();
		const remoteOk = await jobSourceRepository.findBySlug('remoteok');
		await jobSourceRepository.update(remoteOk!.id, {
			isEnabled: false,
			status: 'PAUSED',
			configuration: { searchKeywords: ['svelte'], locations: [] }
		});

		const sources = await jobSourceRepository.ensureDefaults();
		const reloaded = sources.find((source) => source.slug === 'remoteok');
		expect(reloaded?.isEnabled).toBe(false);
		expect(reloaded?.configuration.searchKeywords).toEqual(['svelte']);
		expect(sources[0].id).toBe(first.id);
	});
});
