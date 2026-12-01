import { db } from './database';

/** Test helper: gives every test an empty database. */
export async function resetDatabase(): Promise<void> {
	await db.delete();
	await db.open();
}
