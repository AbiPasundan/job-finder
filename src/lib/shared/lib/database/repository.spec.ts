import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { baseEntitySchema } from '../validation';
import { db } from './database';
import { createRepository } from './repository';
import { resetDatabase } from './testing';
import { runInTransaction } from './transaction';

// The generic repository is exercised on a real table with a minimal schema.
const noteSchema = baseEntitySchema.extend({
	collectionRunId: z.uuid(),
	sourceId: z.uuid(),
	message: z.string().min(1),
	occurredAt: z.iso.datetime(),
	recoverable: z.boolean()
});
type Note = z.infer<typeof noteSchema>;

const repository = createRepository<Note>('collectionErrors', noteSchema);

const input = {
	collectionRunId: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a01',
	sourceId: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a02',
	message: 'Request timed out',
	occurredAt: '2026-11-10T08:00:00.000Z',
	recoverable: true
};

beforeEach(async () => {
	await resetDatabase();
});

describe('createRepository', () => {
	it('should create an entity with a generated id and timestamps', async () => {
		const created = await repository.create(input);

		expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
		expect(created.createdAt).toBe(created.updatedAt);
		expect(await repository.getById(created.id)).toEqual(created);
	});

	it('should get several entities in order and stream valid ones, skipping damaged records', async () => {
		const first = await repository.create(input);
		const second = await repository.create({ ...input, message: 'Second' });
		await db.table('collectionErrors').add({ id: 'broken', message: '' });
		vi.spyOn(console, 'warn').mockImplementation(() => {});

		expect(await repository.getMany([second.id, 'missing', first.id, 'broken'])).toEqual([
			second,
			first
		]);
		const seen: string[] = [];
		await repository.each((note) => seen.push(note.message));
		expect(seen.sort()).toEqual(['Request timed out', 'Second']);
		vi.restoreAllMocks();
	});

	it('should return undefined for an unknown id', async () => {
		expect(await repository.getById('0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1aff')).toBeUndefined();
	});

	it('should reject invalid data without writing it', async () => {
		await expect(repository.create({ ...input, message: '' })).rejects.toMatchObject({
			code: 'VALIDATION_ERROR'
		});
		expect(await repository.count()).toBe(0);
	});

	it('should update fields, refresh updatedAt and keep id and createdAt', async () => {
		const created = await repository.create(input);
		vi.useFakeTimers({ now: Date.parse(created.createdAt) + 60_000, toFake: ['Date'] });

		const updated = await repository.update(created.id, { message: 'Rate limited' });
		vi.useRealTimers();

		expect(updated.message).toBe('Rate limited');
		expect(updated.id).toBe(created.id);
		expect(updated.createdAt).toBe(created.createdAt);
		expect(Date.parse(updated.updatedAt)).toBeGreaterThan(Date.parse(created.updatedAt));
		expect(await repository.getById(created.id)).toEqual(updated);
	});

	it('should leave the stored entity untouched when an update is invalid', async () => {
		const created = await repository.create(input);

		await expect(repository.update(created.id, { message: '' })).rejects.toMatchObject({
			code: 'VALIDATION_ERROR'
		});
		expect(await repository.getById(created.id)).toEqual(created);
	});

	it('should report a missing entity on update', async () => {
		await expect(
			repository.update('0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1aff', { message: 'x' })
		).rejects.toMatchObject({ code: 'NOT_FOUND' });
	});

	it('should remove an entity', async () => {
		const created = await repository.create(input);

		await repository.remove(created.id);

		expect(await repository.getById(created.id)).toBeUndefined();
	});

	it('should insert and replace entities in bulk', async () => {
		const first = await repository.create(input);
		const second = { ...first, id: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a10', message: 'Second' };

		await repository.bulkPut([{ ...first, message: 'Replaced' }, second]);

		expect(await repository.count()).toBe(2);
		expect((await repository.getById(first.id))?.message).toBe('Replaced');
	});

	it('should reject a whole bulk write when one entity is invalid', async () => {
		const first = await repository.create(input);

		await expect(
			repository.bulkPut([
				{ ...first, message: 'Replaced' },
				{ ...first, id: 'not-a-uuid' }
			])
		).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
		expect((await repository.getById(first.id))?.message).toBe('Request timed out');
	});

	it('should skip stored records that no longer pass validation', async () => {
		const valid = await repository.create(input);
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		await db.table('collectionErrors').put({ id: 'legacy-record', message: 42 });

		const all = await repository.getAll();

		expect(all).toEqual([valid]);
		expect(warn).toHaveBeenCalledOnce();
		warn.mockRestore();
	});

	it('should run validated index queries', async () => {
		const created = await repository.create(input);
		await repository.create({ ...input, sourceId: '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a99' });

		const found = await repository.query((table) =>
			table.where('sourceId').equals(input.sourceId).toArray()
		);

		expect(found).toEqual([created]);
	});
});

describe('runInTransaction', () => {
	it('should roll back every write when the scope fails', async () => {
		await expect(
			runInTransaction('rw', ['collectionErrors'], async () => {
				await repository.create(input);
				throw new Error('second step failed');
			})
		).rejects.toThrowError();

		expect(await repository.count()).toBe(0);
	});

	it('should commit every write when the scope succeeds', async () => {
		await runInTransaction('rw', ['collectionErrors'], async () => {
			await repository.create(input);
			await repository.create(input);
		});

		expect(await repository.count()).toBe(2);
	});
});
