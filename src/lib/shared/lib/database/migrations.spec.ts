import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase } from './database';
import { MIGRATIONS, type Migration } from './migrations';
import { SCHEMA_V1, TABLE_NAMES } from './schema';

const NAME = 'JobFinderMigrationTest';

afterEach(async () => {
	await Dexie.delete(NAME);
});

describe('database schema', () => {
	it('should create every table of the data model', async () => {
		const database = createDatabase(NAME);
		await database.open();

		expect(database.tables.map((table) => table.name).sort()).toEqual([...TABLE_NAMES].sort());
		database.close();
	});

	it('should declare versions in ascending order starting at 1', () => {
		const versions = MIGRATIONS.map((migration) => migration.version);

		expect(versions[0]).toBe(1);
		expect(versions).toEqual([...versions].sort((a, b) => a - b));
		expect(new Set(versions).size).toBe(versions.length);
	});
});

describe('migrations', () => {
	it('should clear only the derived match results when upgrading to version 2', async () => {
		const v1 = createDatabase(NAME, [MIGRATIONS[0]]);
		await v1.table('matchResults').add({ id: 'm-1', jobId: 'j', profileId: 'p', score: 50 });
		await v1.table('jobs').add({ id: 'job-1', title: 'Kept' });
		v1.close();

		const v2 = createDatabase(NAME, MIGRATIONS.slice(0, 2));
		await v2.open();
		expect(await v2.table('matchResults').count()).toBe(0);
		expect(await v2.table('jobs').get('job-1')).toEqual({ id: 'job-1', title: 'Kept' });
		v2.close();
	});

	it('should keep existing records and run the upgrade when a new version is added', async () => {
		const v1 = createDatabase(NAME, [{ version: 1, stores: SCHEMA_V1 }]);
		await v1.table('jobs').add({ id: 'job-1', title: 'Backend Developer', company: 'Acme' });
		v1.close();

		const next: Migration[] = [
			{ version: 1, stores: SCHEMA_V1 },
			{
				version: 2,
				stores: { ...SCHEMA_V1, jobs: `${SCHEMA_V1.jobs}, archived` },
				upgrade: (transaction) =>
					transaction
						.table('jobs')
						.toCollection()
						.modify((job) => {
							job.archived = 0;
						})
			}
		];
		const v2 = createDatabase(NAME, next);
		await v2.open();

		expect(v2.verno).toBe(2);
		expect(await v2.table('jobs').get('job-1')).toEqual({
			id: 'job-1',
			title: 'Backend Developer',
			company: 'Acme',
			archived: 0
		});
		expect(await v2.table('jobs').where('archived').equals(0).count()).toBe(1);
		v2.close();
	});

	it('should leave the stored data intact when an upgrade fails', async () => {
		const v1 = createDatabase(NAME, [{ version: 1, stores: SCHEMA_V1 }]);
		await v1.table('jobs').add({ id: 'job-1', title: 'Backend Developer', company: 'Acme' });
		v1.close();

		const broken = createDatabase(NAME, [
			{ version: 1, stores: SCHEMA_V1 },
			{
				version: 2,
				stores: SCHEMA_V1,
				upgrade: async (transaction) => {
					await transaction.table('jobs').clear();
					throw new Error('upgrade failed');
				}
			}
		]);
		await expect(broken.open()).rejects.toThrowError();
		broken.close();

		const reopened = createDatabase(NAME, [{ version: 1, stores: SCHEMA_V1 }]);
		expect(await reopened.table('jobs').count()).toBe(1);
		reopened.close();
	});
});
