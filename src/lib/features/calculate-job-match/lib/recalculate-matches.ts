import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository } from '#entities/job';
import { jobPreferenceRepository } from '#entities/job-preference';
import { matchResultRepository, type MatchResult } from '#entities/match-result';
import { createId } from '#shared/lib/id';
import { calculateMatch, matchInputHash } from '../model/calculate-match';

export interface RecalculationSummary {
	/** False when there is no candidate profile to match against. */
	hasProfile: boolean;
	calculated: number;
	unchanged: number;
	failed: number;
}

const WRITE_BATCH = 500;

/**
 * Brings every job's match result up to date for the active profile. A result is recalculated
 * only when its inputs (job content, profile, preferences or rule version) changed, so calling
 * this often is cheap (MATCHING_RULES.md §14–15).
 */
export async function recalculateMatches(now = Date.now()): Promise<RecalculationSummary> {
	const summary: RecalculationSummary = {
		hasProfile: false,
		calculated: 0,
		unchanged: 0,
		failed: 0
	};
	const [profile, preference] = await Promise.all([
		candidateProfileRepository.getActive(),
		jobPreferenceRepository.getActive()
	]);
	if (!profile) return summary;
	summary.hasProfile = true;

	const existing = new Map(
		(await matchResultRepository.listByProfile(profile.id)).map((result) => [result.jobId, result])
	);
	const timestamp = new Date(now).toISOString();
	const changed: MatchResult[] = [];
	// Calculated while streaming; written afterwards, because a read cursor cannot write.
	await jobRepository.each((job) => {
		const input = { job, profile, preference, now };
		const previous = existing.get(job.id);
		if (previous?.inputHash === matchInputHash(input)) {
			summary.unchanged += 1;
			return;
		}
		try {
			changed.push({
				...calculateMatch(input),
				id: previous?.id ?? createId(),
				createdAt: previous?.createdAt ?? timestamp,
				updatedAt: timestamp
			});
		} catch (error) {
			console.error('[calculate-job-match] Matching failed for one job', error);
			summary.failed += 1;
		}
	});

	for (let start = 0; start < changed.length; start += WRITE_BATCH) {
		await matchResultRepository.bulkPut(changed.slice(start, start + WRITE_BATCH));
	}
	summary.calculated = changed.length;
	return summary;
}
