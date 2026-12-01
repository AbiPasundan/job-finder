import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jobSourceRepository } from '#entities/job-source';
import { db } from '#shared/lib/database';
import {
	addCompany,
	loadSources,
	removeCompany,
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

describe('company boards', () => {
	const greenhouse = async () => (await loadSources()).find((item) => item.slug === 'greenhouse')!;
	const respond = (status: number) =>
		vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{"jobs":[]}', { status }));

	afterEach(() => vi.restoreAllMocks());

	it('should refuse to enable a company board without companies', async () => {
		await expect(setSourceEnabled(await greenhouse(), true)).rejects.toMatchObject({
			userMessage: 'Add at least one company before turning on Greenhouse.'
		});
	});

	it('should add a company after the board check, then allow enabling', async () => {
		const fetchSpy = respond(200);
		const result = await addCompany(await greenhouse(), { token: ' gitlab ', name: 'GitLab' });

		expect(fetchSpy).toHaveBeenCalledWith(
			'https://boards-api.greenhouse.io/v1/boards/gitlab/jobs?content=true',
			expect.objectContaining({ credentials: 'omit' })
		);
		expect(result.ok).toBe(true);
		const saved = await greenhouse();
		expect(saved.configuration.companies).toEqual([{ token: 'gitlab', name: 'GitLab' }]);
		expect(await setSourceEnabled(saved, true)).toMatchObject({ isEnabled: true });
	});

	it('should reject unsafe tokens without a request, duplicates and unknown boards', async () => {
		const fetchSpy = respond(404);
		const unsafe = await addCompany(await greenhouse(), { token: '../x?y', name: 'X' });
		expect(unsafe).toMatchObject({ ok: false, errors: { token: expect.any(String) } });
		expect(fetchSpy).not.toHaveBeenCalled();

		const missing = await addCompany(await greenhouse(), { token: 'nope', name: 'Nope' });
		expect(missing).toEqual({
			ok: false,
			errors: { token: 'Greenhouse has no public job board named "nope".' }
		});

		respond(200);
		await addCompany(await greenhouse(), { token: 'gitlab', name: 'GitLab' });
		const duplicate = await addCompany(await greenhouse(), { token: 'GitLab', name: 'GitLab' });
		expect(duplicate).toMatchObject({ ok: false, errors: { token: expect.any(String) } });
	});

	it('should keep companies when settings are saved and remove one on request', async () => {
		respond(200);
		await addCompany(await greenhouse(), { token: 'gitlab', name: 'GitLab' });
		await addCompany(await greenhouse(), { token: 'figma', name: 'Figma' });

		const saved = await saveSourceConfiguration(await greenhouse(), {
			searchKeywords: 'svelte',
			locations: '',
			maxResults: ''
		});
		expect(saved.ok && saved.source.configuration.companies).toHaveLength(2);

		const removed = await removeCompany(await greenhouse(), 'gitlab');
		expect(removed.configuration.companies).toEqual([{ token: 'figma', name: 'Figma' }]);
	});
});
