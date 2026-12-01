import { db } from './database';
import type { TableName } from './schema';
import { toStorageError } from './storage-error';

/**
 * Runs `scope` in one transaction over the named tables: either every write inside it is
 * committed or none is. Repository calls made inside the scope join the transaction.
 */
export async function runInTransaction<R>(
	mode: 'r' | 'rw',
	tableNames: TableName[],
	scope: () => Promise<R>
): Promise<R> {
	try {
		return await db.transaction(mode, tableNames, scope);
	} catch (error) {
		throw toStorageError(error);
	}
}
