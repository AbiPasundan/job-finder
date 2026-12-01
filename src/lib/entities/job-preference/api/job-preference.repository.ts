import { createRepository } from '#shared/lib/database';
import { jobPreferenceSchema, type JobPreference } from '../model/job-preference.schema';

const preferences = createRepository<JobPreference>('jobPreferences', jobPreferenceSchema);

export const jobPreferenceRepository = {
	...preferences,
	/** The MVP keeps a single preference record; the most recently updated one wins. */
	getActive: async () =>
		(await preferences.query((table) => table.orderBy('updatedAt').reverse().limit(1).toArray()))[0]
};
