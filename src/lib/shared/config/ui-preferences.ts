import { z } from 'zod';
import { createLocalStore } from '../lib/storage';

/**
 * Lightweight UI preferences kept in localStorage (DATA_MODEL.md §1.2). Domain data, including
 * job preferences and source configuration, belongs in IndexedDB (Decision Log D12).
 */
export const uiPreferencesSchema = z.object({
	/** Jobs loaded per "Load more" step in job lists. */
	jobListPageSize: z.number().int().min(10).max(100)
});
export type UiPreferences = z.infer<typeof uiPreferencesSchema>;

export const uiPreferences = createLocalStore<UiPreferences>({
	key: 'job-finder:ui-preferences',
	version: 1,
	schema: uiPreferencesSchema,
	defaults: { jobListPageSize: 20 }
});
