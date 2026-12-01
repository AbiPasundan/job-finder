import type { JobSourceSlug } from '#entities/job-source';
import { AppError, getUserMessage } from '#shared/lib/errors';
import { CollectionFailure } from './http';
import {
	failedResult,
	type CollectionOptions,
	type CollectionResult,
	type JobSourceAdapter
} from '../model/collection.types';
import {
	arbeitnowAdapter,
	ashbyAdapter,
	glintsAdapter,
	greenhouseAdapter,
	himalayasAdapter,
	indeedAdapter,
	jobicyAdapter,
	leverAdapter,
	linkedInAdapter,
	remoteOkAdapter,
	remotiveAdapter,
	wellfoundAdapter,
	weWorkRemotelyAdapter
} from './adapters';

export interface SourceRegistry {
	/** Adds an adapter; a second adapter for the same source is rejected. */
	register(adapter: JobSourceAdapter): void;
	get(sourceId: JobSourceSlug): JobSourceAdapter | undefined;
	list(): JobSourceAdapter[];
}

export function createSourceRegistry(adapters: JobSourceAdapter[] = []): SourceRegistry {
	const registered = new Map<JobSourceSlug, JobSourceAdapter>();
	const registry: SourceRegistry = {
		register(adapter) {
			if (registered.has(adapter.sourceId)) {
				throw new AppError(
					'CONFLICT',
					`An adapter for "${adapter.sourceId}" is already registered`
				);
			}
			registered.set(adapter.sourceId, adapter);
		},
		get: (sourceId) => registered.get(sourceId),
		list: () => [...registered.values()]
	};
	adapters.forEach(registry.register);
	return registry;
}

export const sourceRegistry = createSourceRegistry([
	remoteOkAdapter,
	weWorkRemotelyAdapter,
	linkedInAdapter,
	glintsAdapter,
	indeedAdapter,
	wellfoundAdapter,
	jobicyAdapter,
	arbeitnowAdapter,
	remotiveAdapter,
	himalayasAdapter,
	greenhouseAdapter,
	leverAdapter,
	ashbyAdapter
]);

/**
 * Runs one adapter so that whatever it throws becomes a FAILED result for that source only;
 * one broken adapter never stops the others (COLLECTION_STRATEGY.md §1.1).
 */
export async function runAdapter(
	adapter: JobSourceAdapter,
	options: CollectionOptions
): Promise<CollectionResult> {
	try {
		return await adapter.collect(options);
	} catch (error) {
		if (error instanceof CollectionFailure)
			return failedResult(adapter.sourceId, error.toErrorInput());
		console.error(`[collect-jobs] Adapter "${adapter.sourceId}" failed unexpectedly`, error);
		return failedResult(adapter.sourceId, {
			code: 'UNKNOWN_ERROR',
			message: getUserMessage(error),
			recoverable: true
		});
	}
}
