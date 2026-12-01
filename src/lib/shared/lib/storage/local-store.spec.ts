import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { AppError } from '../errors';
import { createLocalStore } from './local-store';

const schema = z.object({ pageSize: z.number().int().positive(), compact: z.boolean() });
const defaults = { pageSize: 20, compact: false };
const KEY = 'job-finder:test';

function stubStorage(initial: Record<string, string> = {}) {
	const data = new Map(Object.entries(initial));
	const storage = {
		getItem: (key: string) => data.get(key) ?? null,
		setItem: vi.fn((key: string, value: string) => void data.set(key, value)),
		removeItem: (key: string) => void data.delete(key)
	};
	vi.stubGlobal('localStorage', storage);
	return { data, storage };
}

function createStore() {
	return createLocalStore({ key: KEY, version: 2, schema, defaults });
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('createLocalStore', () => {
	it('should return the defaults when nothing is stored', () => {
		stubStorage();

		expect(createStore().read()).toEqual(defaults);
	});

	it('should return what was written', () => {
		stubStorage();
		const store = createStore();

		store.write({ pageSize: 50, compact: true });

		expect(store.read()).toEqual({ pageSize: 50, compact: true });
	});

	it('should return the defaults when the stored JSON is malformed', () => {
		stubStorage({ [KEY]: '{not json' });

		expect(createStore().read()).toEqual(defaults);
	});

	it('should return the defaults when the stored value fails validation', () => {
		stubStorage({ [KEY]: JSON.stringify({ version: 2, data: { pageSize: 'many' } }) });

		expect(createStore().read()).toEqual(defaults);
	});

	it('should migrate a value stored by an older schema version', () => {
		stubStorage({ [KEY]: JSON.stringify({ version: 1, data: { size: 10 } }) });
		const store = createLocalStore({
			key: KEY,
			version: 2,
			schema,
			defaults,
			migrate: (data) => ({ pageSize: (data as { size: number }).size, compact: false })
		});

		expect(store.read()).toEqual({ pageSize: 10, compact: false });
	});

	it('should return the defaults for an older version without a migration', () => {
		stubStorage({ [KEY]: JSON.stringify({ version: 1, data: { pageSize: 10, compact: true } }) });

		expect(createStore().read()).toEqual(defaults);
	});

	it('should return the defaults when browser storage is unavailable', () => {
		vi.stubGlobal('localStorage', undefined);

		expect(createStore().read()).toEqual(defaults);
	});

	it('should report unavailable storage on write instead of failing silently', () => {
		vi.stubGlobal('localStorage', undefined);

		expect(() => createStore().write(defaults)).toThrowError(
			expect.objectContaining({ code: 'STORAGE_UNAVAILABLE' })
		);
	});

	it('should report a full storage as a quota error', () => {
		const { storage } = stubStorage();
		storage.setItem.mockImplementation(() => {
			throw new DOMException('exceeded', 'QuotaExceededError');
		});

		expect(() => createStore().write(defaults)).toThrowError(
			expect.objectContaining({ code: 'STORAGE_QUOTA_EXCEEDED' })
		);
	});

	it('should reject an invalid value without touching the stored one', () => {
		const { data } = stubStorage();
		const store = createStore();
		store.write({ pageSize: 50, compact: true });
		const before = data.get(KEY);

		expect(() => store.write({ pageSize: -1, compact: true })).toThrowError(AppError);
		expect(data.get(KEY)).toBe(before);
	});

	it('should remove only its own key when cleared', () => {
		const { data } = stubStorage({ other: 'keep me' });
		const store = createStore();
		store.write({ pageSize: 50, compact: true });

		store.clear();

		expect(data.has(KEY)).toBe(false);
		expect(data.get('other')).toBe('keep me');
	});
});
