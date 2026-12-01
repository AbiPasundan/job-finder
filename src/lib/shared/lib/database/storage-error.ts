import { AppError, type AppErrorCode } from '../errors';

function errorNames(error: unknown): string[] {
	if (typeof error !== 'object' || error === null) return [];

	// Dexie wraps the native error of an aborted transaction in `inner`.
	const { name, inner } = error as { name?: unknown; inner?: unknown };
	return [name, ...errorNames(inner)].filter((value): value is string => typeof value === 'string');
}

/** Converts anything thrown by Dexie/IndexedDB into an `AppError` with a safe user message. */
export function toStorageError(
	error: unknown,
	fallbackCode: AppErrorCode = 'STORAGE_ERROR'
): AppError {
	if (error instanceof AppError) return error;

	const names = errorNames(error);
	let code = fallbackCode;
	if (names.includes('QuotaExceededError')) code = 'STORAGE_QUOTA_EXCEEDED';
	else if (names.includes('ConstraintError')) code = 'CONFLICT';

	const message = error instanceof Error ? error.message : String(error);
	return new AppError(code, message, { cause: error });
}
