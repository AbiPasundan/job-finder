import type { z } from 'zod';
import { AppError } from '../errors';

export interface LocalStore<T> {
	/** Never throws: missing, unreadable or invalid data yields the defaults. */
	read(): T;
	/** Throws an `AppError` when the value is invalid or cannot be stored. */
	write(value: T): void;
	clear(): void;
}

export interface LocalStoreOptions<T> {
	key: string;
	/** Bump when the stored shape changes; pair it with `migrate` to keep older data. */
	version: number;
	schema: z.ZodType<T>;
	defaults: T;
	migrate?: (data: unknown, fromVersion: number) => unknown;
}

function getStorage(): Storage | undefined {
	try {
		// Accessing the property itself can throw when storage is blocked.
		return globalThis.localStorage ?? undefined;
	} catch {
		return undefined;
	}
}

/**
 * Validated, versioned access to one localStorage key. Reserved for lightweight UI and
 * application settings; domain data belongs in IndexedDB.
 */
export function createLocalStore<T>(options: LocalStoreOptions<T>): LocalStore<T> {
	const { key, version, schema, defaults, migrate } = options;

	function read(): T {
		let raw: string | null | undefined;
		try {
			raw = getStorage()?.getItem(key);
		} catch {
			return defaults;
		}
		if (!raw) return defaults;

		let envelope: unknown;
		try {
			envelope = JSON.parse(raw);
		} catch {
			return defaults;
		}
		if (typeof envelope !== 'object' || envelope === null) return defaults;

		const { version: storedVersion, data } = envelope as { version?: unknown; data?: unknown };
		let candidate = data;
		if (storedVersion !== version) {
			if (!migrate || typeof storedVersion !== 'number') return defaults;
			try {
				candidate = migrate(data, storedVersion);
			} catch {
				return defaults;
			}
		}

		const result = schema.safeParse(candidate);
		return result.success ? result.data : defaults;
	}

	function write(value: T): void {
		const result = schema.safeParse(value);
		if (!result.success) {
			throw new AppError('VALIDATION_ERROR', `Invalid value for "${key}"`, { cause: result.error });
		}

		const storage = getStorage();
		if (!storage) {
			throw new AppError('STORAGE_UNAVAILABLE', 'localStorage is not available');
		}

		try {
			storage.setItem(key, JSON.stringify({ version, data: result.data }));
		} catch (error) {
			const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
			throw new AppError(
				quota ? 'STORAGE_QUOTA_EXCEEDED' : 'STORAGE_ERROR',
				`Could not write "${key}" to localStorage`,
				{ cause: error }
			);
		}
	}

	function clear(): void {
		try {
			getStorage()?.removeItem(key);
		} catch {
			// Nothing to clear when storage is blocked.
		}
	}

	return { read, write, clear };
}
