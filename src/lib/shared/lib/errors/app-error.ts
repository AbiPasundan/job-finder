/** Stable error identifiers for programmatic handling (ERROR_HANDLING.md §4). */
export type AppErrorCode =
	| 'VALIDATION_ERROR'
	| 'FILE_TOO_LARGE'
	| 'UNSUPPORTED_FILE_TYPE'
	| 'FILE_PARSE_ERROR'
	| 'STORAGE_ERROR'
	| 'STORAGE_QUOTA_EXCEEDED'
	| 'STORAGE_UNAVAILABLE'
	| 'COLLECTION_ERROR'
	| 'SOURCE_UNAVAILABLE'
	| 'NETWORK_ERROR'
	| 'MATCHING_ERROR'
	| 'NOT_FOUND'
	| 'CONFLICT'
	| 'PERMISSION_DENIED'
	| 'UNKNOWN_ERROR';

const UNEXPECTED_MESSAGE = 'Something went wrong. Please try again.';

/** Safe, actionable default wording per error code (ERROR_HANDLING.md §6). */
const DEFAULT_USER_MESSAGES: Record<AppErrorCode, string> = {
	VALIDATION_ERROR: 'Some of the information is not valid. Please review it and try again.',
	FILE_TOO_LARGE: 'This file exceeds the maximum allowed size.',
	UNSUPPORTED_FILE_TYPE: 'Please upload a supported CV file.',
	FILE_PARSE_ERROR: "We couldn't read this CV. Please try another file.",
	STORAGE_ERROR: "We couldn't save your changes. Please try again.",
	STORAGE_QUOTA_EXCEEDED: 'Your browser storage is full. Free up some space and try again.',
	STORAGE_UNAVAILABLE:
		'Browser storage is not available. Check that private browsing or site settings are not blocking it.',
	COLLECTION_ERROR: 'Unable to complete job collection.',
	SOURCE_UNAVAILABLE: 'This job source is currently unavailable.',
	NETWORK_ERROR: 'Unable to connect. Check your internet connection and try again.',
	MATCHING_ERROR: "We couldn't calculate the match for this job.",
	NOT_FOUND: 'The requested item could not be found.',
	CONFLICT: 'This action conflicts with existing data.',
	PERMISSION_DENIED: 'Permission was denied for this action.',
	UNKNOWN_ERROR: UNEXPECTED_MESSAGE
};

export interface AppErrorOptions {
	/** Overrides the default user-facing wording of the code. */
	userMessage?: string;
	/** The original error, kept for debugging. */
	cause?: unknown;
}

/**
 * Application-level error: `message` is technical and for logs only, `userMessage` is the only
 * text that may be shown in the interface.
 */
export class AppError extends Error {
	readonly code: AppErrorCode;
	readonly userMessage: string;

	constructor(code: AppErrorCode, message: string, options: AppErrorOptions = {}) {
		super(message, { cause: options.cause });
		this.name = 'AppError';
		this.code = code;
		this.userMessage = options.userMessage ?? DEFAULT_USER_MESSAGES[code];
	}
}

/** Narrows a caught value to an `AppError`, wrapping anything else under `fallbackCode`. */
export function toAppError(error: unknown, fallbackCode: AppErrorCode = 'UNKNOWN_ERROR'): AppError {
	if (error instanceof AppError) return error;

	const message = error instanceof Error ? error.message : String(error);
	return new AppError(fallbackCode, message, { cause: error });
}

/** Text that is safe to show to the user for any caught value. */
export function getUserMessage(error: unknown): string {
	return error instanceof AppError ? error.userMessage : UNEXPECTED_MESSAGE;
}
