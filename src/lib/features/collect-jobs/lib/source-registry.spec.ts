import { describe, expect, it } from 'vitest';
import { JOB_SOURCE_SLUGS, SOURCE_CATALOG } from '#entities/job-source';
import { AppError } from '#shared/lib/errors';
import type { JobSourceAdapter } from '../model/collection.types';
import { createSourceRegistry, runAdapter, sourceRegistry } from './source-registry';

const OPTIONS = { searchKeywords: [], locations: [] };

function fakeAdapter(collect: JobSourceAdapter['collect']): JobSourceAdapter {
	return {
		sourceId: 'remoteok',
		capabilities: SOURCE_CATALOG.remoteok.capabilities,
		getStatus: async () => 'ACTIVE',
		collect
	};
}

describe('sourceRegistry', () => {
	it('should register one adapter per source', () => {
		expect(
			sourceRegistry
				.list()
				.map((adapter) => adapter.sourceId)
				.sort()
		).toEqual([...JOB_SOURCE_SLUGS].sort());
	});

	it('should reject a second adapter for the same source', () => {
		const registry = createSourceRegistry([fakeAdapter(neverCalled)]);
		expect(() => registry.register(fakeAdapter(neverCalled))).toThrow(AppError);
		expect(registry.get('remoteok')).toBeDefined();
		expect(registry.get('linkedin')).toBeUndefined();
	});

	it('should report restricted sources as unavailable without contacting them', async () => {
		for (const slug of ['linkedin', 'glints', 'indeed', 'wellfound'] as const) {
			const adapter = sourceRegistry.get(slug)!;
			expect(await adapter.getStatus()).toBe('UNAVAILABLE');
			const result = await adapter.collect(OPTIONS);
			expect(result).toMatchObject({ sourceId: slug, status: 'FAILED', jobs: [] });
			expect(result.errors).toEqual([
				expect.objectContaining({ code: 'SOURCE_UNAVAILABLE', recoverable: false })
			]);
		}
	});

	it('should report supported feeds as active', async () => {
		expect(await sourceRegistry.get('remoteok')!.getStatus()).toBe('ACTIVE');
		expect(await sourceRegistry.get('weworkremotely')!.getStatus()).toBe('ACTIVE');
	});
});

describe('runAdapter', () => {
	it('should turn a thrown error into a failed result for that source only', async () => {
		const result = await runAdapter(
			fakeAdapter(async () => {
				throw new AppError('NETWORK_ERROR', 'fetch failed');
			}),
			OPTIONS
		);

		expect(result).toMatchObject({ sourceId: 'remoteok', status: 'FAILED', jobs: [] });
		expect(result.errors).toEqual([
			expect.objectContaining({ code: 'NETWORK_ERROR', recoverable: true })
		]);
	});

	it('should pass a successful result through unchanged', async () => {
		const expected = {
			sourceId: 'remoteok' as const,
			status: 'COMPLETED' as const,
			jobs: [],
			statistics: { jobsFound: 0, jobsAccepted: 0, duplicatesDetected: 0 },
			errors: []
		};
		expect(
			await runAdapter(
				fakeAdapter(async () => expected),
				OPTIONS
			)
		).toBe(expected);
	});
});

async function neverCalled(): Promise<never> {
	throw new Error('not called');
}
