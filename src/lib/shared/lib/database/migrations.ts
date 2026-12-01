import type Dexie from 'dexie';
import type { Transaction } from 'dexie';
import { SCHEMA_V1 } from './schema';

export interface Migration {
	version: number;
	/** Complete index definitions of this version; `null` deletes a table. */
	stores: Record<string, string | null>;
	/** Transforms the data written by the previous version. Runs inside the upgrade transaction. */
	upgrade?: (transaction: Transaction) => PromiseLike<unknown> | void;
}

/**
 * Every released database version, oldest first. Never edit a released entry: add a new one
 * with the next version number and an `upgrade` step that preserves existing user data.
 */
export const MIGRATIONS: Migration[] = [
	{ version: 1, stores: SCHEMA_V1 },
	{
		// M8: MatchResult gained confidence, eligibility and unknown category scores. Match
		// results are derived data, recalculated from profile, preferences and jobs, so the
		// old shape is cleared instead of converted. No user-entered data is touched.
		version: 2,
		stores: SCHEMA_V1,
		upgrade: (transaction) => transaction.table('matchResults').clear()
	}
];

export function applyMigrations(database: Dexie, migrations: Migration[]): void {
	for (const migration of migrations) {
		const version = database.version(migration.version).stores(migration.stores);
		if (migration.upgrade) version.upgrade(migration.upgrade);
	}
}
