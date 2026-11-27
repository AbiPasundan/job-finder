import { beforeEach, describe, expect, it } from 'vitest';
import { jobSourceRepository } from '#entities/job-source';
import { db } from '#shared/lib/database';
import {
	loadSources,
	saveSourceConfiguration,
	setSourceEnabled,
	validateSourceConfiguration
} from './manage-sources';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

async function source(slug: 'remoteok' | 'linkedin') {
	return (await loadSources()).find((item) => item.slug === slug)!;
}

describe('validateSourceConfiguration', () => {
	it('should split, trim and deduplicate terms and parse the limit', () => {
		expect(
			validateSourceConfiguration({
				searchKeywords: ' Svelte, svelte ,, TypeScript ',
				locations: '',
				maxResults: ' 50 '
			})
		).toEqual({
			ok: true,
			data: { searchKeywords: ['Svelte', 'TypeScript'], locations: [], maxResults: 50 }
		});
	});

	it('should treat a blank limit as no limit and reject invalid ones', () => {
		const blank = validateSourceConfiguration({
			searchKeywords: '',
			locations: '',
			maxResults: ''
		});
		expect(blank).toEqual({ ok: true, data: { searchKeywords: [], locations: [] } });

		for (const maxResults of ['abc', '1.5', '0', '501']) {
			const result = validateSourceConfiguration({ searchKeywords: '', locations: '', maxResults });
			expect(result.ok, maxResults).toBe(false);
			if (!result.ok) expect(Object.keys(result.errors)).toEqual(['maxResults']);
		}
	});

	it('should reject too many terms', () => {
		const searchKeywords = Array.from({ length: 21 }, (_, i) => `k${i}`).join(',');
		const result = validateSourceConfiguration({ searchKeywords, locations: '', maxResults: '' });
		expect(result.ok).toBe(false);
	});
});

describe('setSourceEnabled', () => {
	it('should persist pausing and re-enabling a supported source', async () => {
		const paused = await setSourceEnabled(await source('remoteok'), false);
		expect(paused).toMatchObject({ isEnabled: false, status: 'PAUSED' });
		expect(await jobSourceRepository.getById(paused.id)).toMatchObject({ isEnabled: false });

		const active = await setSourceEnabled(paused, true);
		expect(active).toMatchObject({ isEnabled: true, status: 'ACTIVE' });
	});

	it('should never enable a restricted source', async () => {
		const linkedin = await source('linkedin');
		await expect(setSourceEnabled(linkedin, true)).rejects.toMatchObject({
			code: 'SOURCE_UNAVAILABLE'
		});
		expect(await jobSourceRepository.getById(linkedin.id)).toMatchObject({
			isEnabled: false,
			status: 'UNAVAILABLE'
		});
	});
});

describe('saveSourceConfiguration', () => {
	it('should persist valid settings and write nothing when invalid', async () => {
		const remoteOk = await source('remoteok');
		const saved = await saveSourceConfiguration(remoteOk, {
			searchKeywords: 'svelte',
			locations: 'worldwide',
			maxResults: '100'
		});
		expect(saved.ok).toBe(true);

		const invalid = await saveSourceConfiguration(remoteOk, {
			searchKeywords: '',
			locations: '',
			maxResults: '-1'
		});
		expect(invalid.ok).toBe(false);
		expect((await jobSourceRepository.getById(remoteOk.id))?.configuration).toEqual({
			searchKeywords: ['svelte'],
			locations: ['worldwide'],
			maxResults: 100
		});
	});
});
