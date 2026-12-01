import type { CollectionErrorCode, CollectionErrorInput } from '../model/collection.types';

/** A source request that failed in a known way; `runAdapter` turns it into a result error. */
export class CollectionFailure extends Error {
	readonly code: CollectionErrorCode;
	readonly recoverable: boolean;
	/** Server-requested wait (Retry-After), when given. */
	readonly retryAfterMs?: number;

	constructor(
		code: CollectionErrorCode,
		message: string,
		options: { recoverable: boolean; retryAfterMs?: number; cause?: unknown }
	) {
		super(message, { cause: options.cause });
		this.name = 'CollectionFailure';
		this.code = code;
		this.recoverable = options.recoverable;
		this.retryAfterMs = options.retryAfterMs;
	}

	toErrorInput(): CollectionErrorInput {
		return { code: this.code, message: this.message, recoverable: this.recoverable };
	}
}

export interface FetchTextOptions {
	signal?: AbortSignal;
	timeoutMs?: number;
	/** Retries after the first attempt, for recoverable failures only. */
	retries?: number;
	baseDelayMs?: number;
	/** Longest wait between attempts; a longer Retry-After ends the retries. */
	maxDelayMs?: number;
}

const isAbort = (error: unknown) =>
	error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');

function parseRetryAfter(value: string | null): number | undefined {
	if (!value) return undefined;
	const seconds = Number(value);
	if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
	const date = Date.parse(value);
	return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

function failureForStatus(response: Response, name: string): CollectionFailure {
	const status = response.status;
	if (status === 429) {
		return new CollectionFailure('RATE_LIMITED', `${name} is limiting requests (HTTP 429).`, {
			recoverable: true,
			retryAfterMs: parseRetryAfter(response.headers.get('Retry-After'))
		});
	}
	if (status === 401 || status === 403) {
		return new CollectionFailure('PERMISSION_DENIED', `${name} refused access (HTTP ${status}).`, {
			recoverable: false
		});
	}
	return new CollectionFailure('HTTP_ERROR', `${name} answered with HTTP ${status}.`, {
		// Server errors are usually temporary; other client errors need a configuration change.
		recoverable: status >= 500
	});
}

async function attempt(
	url: string,
	name: string,
	signal: AbortSignal | undefined,
	timeoutMs: number
): Promise<string> {
	const timeout = AbortSignal.timeout(timeoutMs);
	const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
	try {
		const response = await fetch(url, { signal: combined, credentials: 'omit' });
		if (!response.ok) throw failureForStatus(response, name);
		return await response.text();
	} catch (error) {
		if (error instanceof CollectionFailure) throw error;
		if (signal?.aborted) {
			throw new CollectionFailure('CANCELLED', 'Collection was cancelled.', {
				recoverable: true,
				cause: error
			});
		}
		if (timeout.aborted || isAbort(error)) {
			throw new CollectionFailure('TIMEOUT', `${name} did not answer in time.`, {
				recoverable: true,
				cause: error
			});
		}
		// The browser reports offline, DNS and CORS failures the same way: as a TypeError.
		throw new CollectionFailure(
			'NETWORK_ERROR',
			`${name} could not be reached. Check your connection; the browser may also be blocking the request.`,
			{ recoverable: true, cause: error }
		);
	}
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(resolve, ms);
		signal?.addEventListener(
			'abort',
			() => {
				clearTimeout(timer);
				reject(
					new CollectionFailure('CANCELLED', 'Collection was cancelled.', { recoverable: true })
				);
			},
			{ once: true }
		);
	});
}

/**
 * GETs a public feed without cookies. Recoverable failures are retried with exponential backoff
 * and jitter, honouring Retry-After (COLLECTION_STRATEGY.md §11).
 */
export async function fetchText(
	url: string,
	name: string,
	{
		signal,
		timeoutMs = 20_000,
		retries = 2,
		baseDelayMs = 2_000,
		maxDelayMs = 30_000
	}: FetchTextOptions = {}
): Promise<string> {
	for (let attemptIndex = 0; ; attemptIndex++) {
		try {
			return await attempt(url, name, signal, timeoutMs);
		} catch (error) {
			const failure = error as CollectionFailure;
			if (!failure.recoverable || failure.code === 'CANCELLED' || attemptIndex >= retries) {
				throw failure;
			}
			const backoff = baseDelayMs * 2 ** attemptIndex * (0.5 + Math.random() / 2);
			const delay = failure.retryAfterMs ?? backoff;
			if (delay > maxDelayMs) throw failure;
			await wait(delay, signal);
		}
	}
}
