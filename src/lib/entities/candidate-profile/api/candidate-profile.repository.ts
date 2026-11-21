import { createRepository } from '#shared/lib/database';
import { candidateProfileSchema, type CandidateProfile } from '../model/candidate-profile.schema';

const profiles = createRepository<CandidateProfile>('candidateProfiles', candidateProfileSchema);

export const candidateProfileRepository = {
	...profiles,
	/** The MVP keeps a single profile; the most recently updated one wins if more exist. */
	getActive: async () =>
		(await profiles.query((table) => table.orderBy('updatedAt').reverse().limit(1).toArray()))[0]
};
