import { beforeEach, describe, expect, it } from 'vitest';
import { collectionErrorRepository, collectionRunRepository } from '#entities/collection-run';
import { jobRepository } from '#entities/job';
import { jobSourceRepository, SOURCE_CATALOG, type JobSourceSlug } from '#entities/job-source';
import { db } from '#shared/lib/database';
import type { CollectionResult, JobSourceAdapter } from '../model/collection.types';
import { collectJobs, isCollectionRunning } from './collection-manager';
import { CollectionFailure } from './http';
import { createSourceRegistry } from './source-registry';
import { makeJobInput } from './test-jobs';

beforeEach(async () => {
	await db.delete();
	await db.open();
	// Most tests cover the two original feeds; newer sources are enabled only where tested.
	for (const source of await jobSourceRepository.ensureDefaults()) {
		if (['jobicy', 'remotive', 'himalayas'].includes(source.slug)) {
			await jobSourceRepository.update(source.id, { isEnabled: false, status: 'PAUSED' });
		}
	}
});

function adapter(sourceId: JobSourceSlug, collect: JobSourceAdapter['collect']): JobSourceAdapter {
	return {
		sourceId,
		capabilities: SOURCE_CATALOG[sourceId].capabilities,
		getStatus: async () => 'ACTIVE',
		collect
	};
}

const completed = (sourceId: JobSourceSlug, count: number): CollectionResult => ({
	sourceId,
	status: 'COMPLETED',
	jobs: Array.from({ length: count }, (_, i) =>
		makeJobInput({ externalId: `${sourceId}-${i}`, title: `Job ${i}` })
	),
	statistics: { jobsFound: count, jobsAccepted: count, duplicatesDetected: 0 },
	errors: []
});

const okRemoteOk = adapter('remoteok', async () => completed('remoteok', 2));
const failingWwr = adapter('weworkremotely', async () => {
	throw new CollectionFailure('NETWORK_ERROR', 'We Work Remotely could not be reached.', {
		recoverable: true
	});
});

describe('collectJobs', () => {
	it('should keep collecting when one source fails and record the partial run', async () => {
		const run = await collectJobs({ registry: createSourceRegistry([okRemoteOk, failingWwr]) });

		expect(run).toMatchObject({
			status: 'PARTIAL',
			statistics: {
				totalSources: 2,
				successfulSources: 1,
				failedSources: 1,
				jobsFound: 2,
				jobsCreated: 2,
				jobsUpdated: 0,
				duplicatesSkipped: 0
			},
			errors: ['We Work Remotely: We Work Remotely could not be reached.']
		});
		expect(run.completedAt).toBeDefined();
		expect(await jobRepository.count()).toBe(2);

		const wwr = await jobSourceRepository.findBySlug('weworkremotely');
		const remoteOk = await jobSourceRepository.findBySlug('remoteok');
		expect(wwr).toMatchObject({
			status: 'ERROR',
			lastError: 'We Work Remotely could not be reached.'
		});
		expect(wwr?.lastCollectedAt).toBeUndefined();
		expect(remoteOk).toMatchObject({ status: 'ACTIVE', lastError: undefined });
		expect(remoteOk?.lastCollectedAt).toBeDefined();

		const errors = await collectionErrorRepository.listByRun(run.id);
		expect(errors).toEqual([
			expect.objectContaining({ sourceId: wwr?.id, errorCode: 'NETWORK_ERROR', recoverable: true })
		]);
	});

	it('should report COMPLETED only when every source succeeded, and count re-seen jobs', async () => {
		const registry = createSourceRegistry([
			okRemoteOk,
			adapter('weworkremotely', async () => completed('weworkremotely', 1))
		]);
		expect((await collectJobs({ registry })).status).toBe('COMPLETED');
		const second = await collectJobs({ registry });
		expect(second.statistics).toMatchObject({ jobsCreated: 0, duplicatesSkipped: 3 });
	});

	it('should skip disabled and restricted sources and retry only the requested ones', async () => {
		const wwr = (await jobSourceRepository.ensureDefaults()).find(
			(s) => s.slug === 'weworkremotely'
		)!;
		const registry = createSourceRegistry([okRemoteOk, failingWwr]);

		const run = await collectJobs({ registry, sourceIds: [wwr.id] });
		expect(run.sourceIds).toEqual([wwr.id]);
		expect(run.status).toBe('FAILED');

		await jobSourceRepository.update(wwr.id, { isEnabled: false, status: 'PAUSED' });
		const remoteOkOnly = await collectJobs({ registry });
		expect(remoteOkOnly.statistics.totalSources).toBe(1);
	});

	it('should collect a company board only once it has a company (D27)', async () => {
		const greenhouse = (await jobSourceRepository.findBySlug('greenhouse'))!;
		await jobSourceRepository.update(greenhouse.id, { isEnabled: true, status: 'ACTIVE' });
		const okGreenhouse = adapter('greenhouse', async () => completed('greenhouse', 1));
		const registry = createSourceRegistry([okRemoteOk, failingWwr, okGreenhouse]);

		const withoutCompanies = await collectJobs({ registry });
		expect(withoutCompanies.sourceIds).not.toContain(greenhouse.id);

		await jobSourceRepository.update(greenhouse.id, {
			configuration: { ...greenhouse.configuration, companies: [{ token: 'acme', name: 'Acme' }] }
		});
		const withCompany = await collectJobs({ registry });
		expect(withCompany.sourceIds).toContain(greenhouse.id);
	});

	it('should keep a source paused when the user pauses it during collection', async () => {
		const registry = createSourceRegistry([
			adapter('remoteok', async () => {
				const source = await jobSourceRepository.findBySlug('remoteok');
				await jobSourceRepository.update(source!.id, { isEnabled: false, status: 'PAUSED' });
				return completed('remoteok', 1);
			}),
			failingWwr
		]);
		await collectJobs({ registry });
		expect(await jobSourceRepository.findBySlug('remoteok')).toMatchObject({
			isEnabled: false,
			status: 'PAUSED'
		});
	});

	it('should refuse to start without an enabled source', async () => {
		for (const source of await jobSourceRepository.ensureDefaults()) {
			await jobSourceRepository.update(source.id, { isEnabled: false });
		}
		await expect(collectJobs()).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
		expect(await collectionRunRepository.count()).toBe(0);
	});

	it('should prevent overlapping runs', async () => {
		let release!: () => void;
		const slow = adapter(
			'remoteok',
			() => new Promise((resolve) => (release = () => resolve(completed('remoteok', 0))))
		);
		const registry = createSourceRegistry([slow]);
		await jobSourceRepository.ensureDefaults();
		const wwr = await jobSourceRepository.findBySlug('weworkremotely');
		await jobSourceRepository.update(wwr!.id, { isEnabled: false });

		const first = collectJobs({ registry });
		await expect.poll(() => isCollectionRunning()).toBe(true);
		await expect(collectJobs({ registry })).rejects.toMatchObject({ code: 'CONFLICT' });
		await expect.poll(() => release !== undefined).toBe(true);
		release();
		expect((await first).status).toBe('COMPLETED');
		expect(isCollectionRunning()).toBe(false);
	});

	it('should end as CANCELLED without recording errors when aborted', async () => {
		const controller = new AbortController();
		const registry = createSourceRegistry([
			adapter('remoteok', async ({ signal }) => {
				controller.abort();
				throw new CollectionFailure('CANCELLED', 'Collection was cancelled.', {
					recoverable: true,
					cause: signal?.reason
				});
			}),
			failingWwr
		]);

		const run = await collectJobs({ registry, signal: controller.signal, concurrency: 1 });
		expect(run.status).toBe('CANCELLED');
		expect(await collectionErrorRepository.count()).toBe(0);
		expect((await jobSourceRepository.findBySlug('remoteok'))?.status).toBe('ACTIVE');
	});

	it('should close a run left RUNNING by a closed tab', async () => {
		const stale = await collectionRunRepository.create({
			status: 'RUNNING',
			startedAt: '2026-11-27T08:00:00.000Z',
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
		await collectJobs({ registry: createSourceRegistry([okRemoteOk, failingWwr]) });
		expect((await collectionRunRepository.getById(stale.id))?.status).toBe('CANCELLED');
	});

	describe('minimum interval per source', () => {
		const okRemotive = adapter('remotive', async () => completed('remotive', 1));

		async function enableRemotive() {
			const remotive = await jobSourceRepository.findBySlug('remotive');
			await jobSourceRepository.update(remotive!.id, { isEnabled: true, status: 'ACTIVE' });
		}

		it('should skip a source inside its interval and keep collecting the others', async () => {
			await enableRemotive();
			const registry = createSourceRegistry([okRemoteOk, okRemotive, failingWwr]);
			const first = await collectJobs({ registry });
			expect(first.statistics.totalSources).toBe(3);
			const remotive = await jobSourceRepository.findBySlug('remotive');
			const waitMs =
				Date.parse(remotive!.nextCollectionAt!) - Date.parse(remotive!.lastCollectedAt!);
			expect(waitMs).toBe(360 * 60_000);
			// Sources without a published limit get no waiting time.
			expect((await jobSourceRepository.findBySlug('remoteok'))?.nextCollectionAt).toBeUndefined();

			const progress: [string, string][] = [];
			const second = await collectJobs({
				registry,
				onprogress: (source, state) => progress.push([source.slug, state])
			});
			expect(second.statistics.totalSources).toBe(2);
			expect(progress).toContainEqual(['remotive', 'SKIPPED']);
			// Skipping does not change the source's health.
			expect(await jobSourceRepository.findBySlug('remotive')).toMatchObject({ status: 'ACTIVE' });
		});

		it('should wait after a failed attempt too', async () => {
			await enableRemotive();
			const failing = adapter('remotive', async () => {
				throw new CollectionFailure('RATE_LIMITED', 'Remotive is rate limiting.', {
					recoverable: true
				});
			});
			await collectJobs({ registry: createSourceRegistry([okRemoteOk, failing, failingWwr]) });
			expect((await jobSourceRepository.findBySlug('remotive'))?.nextCollectionAt).toBeDefined();
		});

		it('should explain when every requested source is waiting, without starting a run', async () => {
			await enableRemotive();
			const remotive = await jobSourceRepository.findBySlug('remotive');
			const registry = createSourceRegistry([okRemotive]);
			await collectJobs({ registry, sourceIds: [remotive!.id] });
			const runs = await collectionRunRepository.count();

			await expect(collectJobs({ registry, sourceIds: [remotive!.id] })).rejects.toMatchObject({
				code: 'CONFLICT',
				userMessage: expect.stringContaining('Try again after')
			});
			expect(await collectionRunRepository.count()).toBe(runs);
		});
	});
});
