import { z } from 'zod';
import { createLocalStore } from '#shared/lib/storage';

export const COLLECTION_INTERVALS = [15, 30, 60, 180, 360, 720, 1440] as const;

/** Automatic collection settings: small app settings, kept in localStorage. */
export const collectionSettingsSchema = z.object({
	autoCollect: z.boolean(),
	intervalMinutes: z.number().int().min(15).max(1440)
});
export type CollectionSettings = z.infer<typeof collectionSettingsSchema>;

export const collectionSettings = createLocalStore<CollectionSettings>({
	key: 'job-finder:collection-settings',
	version: 1,
	schema: collectionSettingsSchema,
	// COLLECTION_STRATEGY.md §6.1: automatic collection every 30 minutes.
	defaults: { autoCollect: true, intervalMinutes: 30 }
});
