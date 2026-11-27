import { candidateProfileRepository } from '#entities/candidate-profile';
import { collectionRunRepository } from '#entities/collection-run';
import { jobSourceRepository } from '#entities/job-source';

export interface ShellSummary {
	profile?: { name: string; email?: string };
	/** `failing` when an enabled source is in error. */
	sourcesStatus?: 'healthy' | 'failing';
	/** True when the last collection run did not fully succeed. */
	hasCollectionAlert: boolean;
}

/** Live values for the sidebar and header, from stored data only. */
export async function loadShellSummary(): Promise<ShellSummary> {
	const [profile, sources, [lastRun]] = await Promise.all([
		candidateProfileRepository.getActive(),
		jobSourceRepository.getAll(),
		collectionRunRepository.listRecent(1)
	]);
	const enabled = sources.filter((source) => source.isEnabled);
	return {
		profile: profile && { name: profile.fullName, email: profile.email },
		sourcesStatus:
			enabled.length === 0
				? undefined
				: enabled.some((source) => source.status === 'ERROR')
					? 'failing'
					: 'healthy',
		hasCollectionAlert: lastRun?.status === 'PARTIAL' || lastRun?.status === 'FAILED'
	};
}
