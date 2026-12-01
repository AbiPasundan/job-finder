import { CollectionFailure } from '../http';

/** Parses a JSON body, reporting anything else (e.g. an HTML error page) as an invalid response. */
export function parseJson(body: string, name: string): unknown {
	try {
		return JSON.parse(body);
	} catch (error) {
		throw new CollectionFailure('INVALID_RESPONSE', `${name} returned data that is not JSON.`, {
			recoverable: true,
			cause: error
		});
	}
}

/** The array at `key` of a JSON object, or an invalid-response failure. */
export function readList(data: unknown, key: string, name: string): Record<string, unknown>[] {
	const list = (data as Record<string, unknown> | null)?.[key];
	if (!Array.isArray(list)) {
		throw new CollectionFailure('INVALID_RESPONSE', `${name} returned an unexpected format.`, {
			recoverable: true
		});
	}
	return list.filter(
		(item): item is Record<string, unknown> => typeof item === 'object' && item !== null
	);
}
