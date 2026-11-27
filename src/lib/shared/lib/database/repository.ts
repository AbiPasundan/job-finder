import type { Table } from 'dexie';
import { z } from 'zod';
import type { BaseEntity } from '../../types';
import { getCurrentTimestamp } from '../date';
import { AppError } from '../errors';
import { createId } from '../id';
import { db } from './database';
import { RELATIONS } from './relations';
import type { TableName } from './schema';
import { toStorageError } from './storage-error';

export type EntityInput<T extends BaseEntity> = Omit<T, keyof BaseEntity>;
export type EntityChanges<T extends BaseEntity> = Partial<EntityInput<T>>;

export interface Repository<T extends BaseEntity> {
	getById(id: string): Promise<T | undefined>;
	getAll(): Promise<T[]>;
	/** The valid entities with these ids, in the same order; missing or invalid ones are left out. */
	getMany(ids: string[]): Promise<T[]>;
	/** Streams every valid entity through `visit` without loading the whole table into memory. */
	each(visit: (entity: T) => void): Promise<void>;
	count(): Promise<number>;
	/** Stores a new entity with a generated id and timestamps. */
	create(input: EntityInput<T>): Promise<T>;
	/** Inserts or replaces a complete entity as given (used by imports and bulk pipelines). */
	put(entity: T): Promise<T>;
	bulkPut(entities: T[]): Promise<void>;
	/** Applies changes to an existing entity; `id` and `createdAt` never change. */
	update(id: string, changes: EntityChanges<T>): Promise<T>;
	/** Removes an entity, honouring the relations declared in `relations.ts`. */
	remove(id: string): Promise<void>;
	/** Runs an index query and returns only the records that pass validation. */
	query(run: (table: Table<T, string>) => PromiseLike<T[]>): Promise<T[]>;
}

/**
 * Data access for one table. Everything written is validated with `schema` first, and everything
 * read is validated again so that a damaged or outdated record is skipped instead of crashing
 * the application (ERROR_HANDLING.md §10).
 */
export function createRepository<T extends BaseEntity>(
	tableName: TableName,
	schema: z.ZodType<T>
): Repository<T> {
	const table = () => db.table<T, string>(tableName);

	function validate(candidate: unknown): T {
		const result = schema.safeParse(candidate);
		if (!result.success) {
			throw new AppError(
				'VALIDATION_ERROR',
				`Invalid "${tableName}" record:\n${z.prettifyError(result.error)}`,
				{ cause: result.error }
			);
		}
		return result.data;
	}

	function keepValid(records: unknown[]): T[] {
		const valid: T[] = [];
		let skipped = 0;
		for (const record of records) {
			const result = schema.safeParse(record);
			if (result.success) valid.push(result.data);
			else skipped += 1;
		}
		// Only the count is logged: records can contain personal data.
		if (skipped > 0) {
			console.warn(`[database] Skipped ${skipped} invalid record(s) in "${tableName}".`);
		}
		return valid;
	}

	async function guard<R>(operation: () => PromiseLike<R>): Promise<R> {
		try {
			return await operation();
		} catch (error) {
			throw toStorageError(error);
		}
	}

	async function removeWithRelations(id: string): Promise<void> {
		const relations = RELATIONS.filter((relation) => relation.parent === tableName);
		const tables = [tableName, ...relations.map((relation) => relation.child)];

		await db.transaction('rw', tables, async () => {
			for (const relation of relations) {
				const children = db
					.table(relation.child)
					.filter((child: Record<string, unknown>) => child[relation.key] === id);

				if (relation.onDelete === 'restrict') {
					if ((await children.count()) > 0) {
						throw new AppError(
							'CONFLICT',
							`Cannot remove ${tableName}/${id}: referenced by ${relation.child}`,
							{ userMessage: relation.message }
						);
					}
				} else if (relation.onDelete === 'cascade') {
					await children.delete();
				} else {
					await children.modify((child: Record<string, unknown>) => {
						delete child[relation.key];
					});
				}
			}
			await table().delete(id);
		});
	}

	return {
		getById: (id) =>
			guard(async () => {
				const record = await table().get(id);
				return record === undefined ? undefined : keepValid([record])[0];
			}),

		getAll: () => guard(async () => keepValid(await table().toArray())),

		getMany: (ids) =>
			guard(async () =>
				keepValid((await table().bulkGet(ids)).filter((record) => record !== undefined))
			),

		each: (visit) =>
			guard(async () => {
				let skipped = 0;
				await table().each((record) => {
					const result = schema.safeParse(record);
					if (result.success) visit(result.data);
					else skipped += 1;
				});
				if (skipped > 0) {
					console.warn(`[database] Skipped ${skipped} invalid record(s) in "${tableName}".`);
				}
			}),

		count: () => guard(() => table().count()),

		create: (input) =>
			guard(async () => {
				const now = getCurrentTimestamp();
				const entity = validate({ ...input, id: createId(), createdAt: now, updatedAt: now });
				await table().add(entity);
				return entity;
			}),

		put: (entity) =>
			guard(async () => {
				const valid = validate(entity);
				await table().put(valid);
				return valid;
			}),

		bulkPut: (entities) =>
			guard(async () => {
				await table().bulkPut(entities.map(validate));
			}),

		update: (id, changes) =>
			guard(() =>
				db.transaction('rw', tableName, async () => {
					const existing = await table().get(id);
					if (existing === undefined) {
						throw new AppError('NOT_FOUND', `No "${tableName}" record with id ${id}`);
					}

					const entity = validate({
						...existing,
						...changes,
						id: existing.id,
						createdAt: existing.createdAt,
						updatedAt: getCurrentTimestamp()
					});
					await table().put(entity);
					return entity;
				})
			),

		remove: (id) => guard(() => removeWithRelations(id)),

		query: (run) => guard(async () => keepValid(await run(table())))
	};
}
