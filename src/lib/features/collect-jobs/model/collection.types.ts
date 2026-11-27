import { z } from 'zod';
import { jobSchema } from '#entities/job';
import type { JobSourceSlug, SourceCapabilities, SourceConfiguration } from '#entities/job-source';
import { httpUrlSchema } from '#shared/lib/validation';
import type { SourceStatus } from '#shared/types';

/** Settings an adapter receives for one collection (COLLECTION_STRATEGY.md §3.1). */
export interface CollectionOptions extends SourceConfiguration {
	signal?: AbortSignal;
}

/**
 * What an adapter produces before the collection manager turns it into a `Job`: the job fields a
 * source can provide, plus attribution. Adapters must validate their output with this schema.
 */
export const normalizedJobInputSchema = jobSchema
	.pick({
		title: true,
		company: true,
		description: true,
		descriptionText: true,
		location: true,
		workMode: true,
		employmentType: true,
		experienceLevel: true,
		salary: true,
		requirements: true,
		applicationUrl: true,
		postedAt: true,
		expiresAt: true
	})
	.extend({
		externalId: z.string().min(1).optional(),
		sourceUrl: httpUrlSchema,
		rawData: z.record(z.string(), z.unknown())
	});
export type NormalizedJobInput = z.infer<typeof normalizedJobInputSchema>;

/** Error categories of one source (COLLECTION_STRATEGY.md §11). */
export type CollectionErrorCode =
	| 'NETWORK_ERROR'
	| 'TIMEOUT'
	| 'HTTP_ERROR'
	| 'RATE_LIMITED'
	| 'INVALID_RESPONSE'
	| 'VALIDATION_ERROR'
	| 'SOURCE_UNAVAILABLE'
	| 'PERMISSION_DENIED'
	| 'CANCELLED'
	| 'UNKNOWN_ERROR';

/** One source-level problem; the manager stores it as a `CollectionError`. */
export interface CollectionErrorInput {
	code: CollectionErrorCode;
	message: string;
	/** True when retrying later can succeed (network, timeout); false for configuration or policy. */
	recoverable: boolean;
}

export interface CollectionResult {
	sourceId: JobSourceSlug;
	status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
	jobs: NormalizedJobInput[];
	statistics: { jobsFound: number; jobsAccepted: number; duplicatesDetected: number };
	errors: CollectionErrorInput[];
}

/**
 * Contract of every source integration (COLLECTION_STRATEGY.md §3). Adapters never write to the
 * database; persistence belongs to the collection manager.
 */
export interface JobSourceAdapter {
	readonly sourceId: JobSourceSlug;
	readonly capabilities: SourceCapabilities;
	/** Whether the integration itself can be used, independent of the user's enable switch. */
	getStatus(): Promise<SourceStatus>;
	collect(options: CollectionOptions): Promise<CollectionResult>;
}

/** Health of one source across runs (COLLECTION_STRATEGY.md §14). */
export interface SourceHealth {
	sourceId: JobSourceSlug;
	status: SourceStatus;
	lastSuccessfulRun?: string;
	lastFailedRun?: string;
	consecutiveFailures: number;
	lastError?: string;
	averageDurationMs?: number;
}

export function failedResult(
	sourceId: JobSourceSlug,
	...errors: CollectionErrorInput[]
): CollectionResult {
	return {
		sourceId,
		status: 'FAILED',
		jobs: [],
		statistics: { jobsFound: 0, jobsAccepted: 0, duplicatesDetected: 0 },
		errors
	};
}
