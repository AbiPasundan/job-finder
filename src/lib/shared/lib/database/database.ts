import Dexie from 'dexie';
import { AppError } from '../errors';
import { applyMigrations, MIGRATIONS, type Migration } from './migrations';
import { DATABASE_NAME } from './schema';
import { toStorageError } from './storage-error';

export function createDatabase(name: string = DATABASE_NAME, migrations: Migration[] = MIGRATIONS) {
	const database = new Dexie(name);
	applyMigrations(database, migrations);
	return database;
}

/** The application database. Creating it does not touch IndexedDB; the first query opens it. */
export const db = createDatabase();

export function isIndexedDbAvailable(): boolean {
	try {
		return typeof indexedDB !== 'undefined' && indexedDB !== null;
	} catch {
		return false;
	}
}

/** Opens the database up front so that an unusable storage is reported once, at startup. */
export async function openDatabase(): Promise<void> {
	if (!isIndexedDbAvailable()) {
		throw new AppError('STORAGE_UNAVAILABLE', 'IndexedDB is not available in this browser');
	}

	try {
		await db.open();
	} catch (error) {
		throw toStorageError(error, 'STORAGE_UNAVAILABLE');
	}
}
