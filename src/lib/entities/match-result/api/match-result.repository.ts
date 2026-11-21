import { createRepository } from '#shared/lib/database';
import { matchResultSchema, type MatchResult } from '../model/match-result.schema';

const matchResults = createRepository<MatchResult>('matchResults', matchResultSchema);

export const matchResultRepository = {
	...matchResults,
	findByJobAndProfile: async (jobId: string, profileId: string) =>
		(
			await matchResults.query((table) =>
				table.where('[jobId+profileId]').equals([jobId, profileId]).toArray()
			)
		)[0],
	listByProfile: (profileId: string) =>
		matchResults.query((table) => table.where('profileId').equals(profileId).toArray())
};
