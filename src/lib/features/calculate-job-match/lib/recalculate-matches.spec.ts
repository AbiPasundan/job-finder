import { beforeEach, describe, expect, it } from 'vitest';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository } from '#entities/job';
import { jobPreferenceRepository } from '#entities/job-preference';
import { matchResultRepository } from '#entities/match-result';
import { db } from '#shared/lib/database';
import { MATCHING_VERSION } from '../model/matching-config';
import { NOW, makeJob, makePreference, makeProfile } from '../model/test-data';
import { recalculateMatches } from './recalculate-matches';

const strip = <T extends { id: string; createdAt: string; updatedAt: string }>(entity: T) => {
	const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = entity;
	return rest;
};

beforeEach(async () => {
	await db.delete();
	await db.open();
});

async function seed() {
	const profile = await candidateProfileRepository.create(strip(makeProfile()));
	const first = await jobRepository.create(strip(makeJob()));
	const second = await jobRepository.create(strip(makeJob({ title: 'Backend Developer' })));
	return { profile, first, second };
}

describe('recalculateMatches', () => {
	it('should do nothing without a profile', async () => {
		await jobRepository.create(strip(makeJob()));
		expect(await recalculateMatches(NOW)).toEqual({
			hasProfile: false,
			calculated: 0,
			unchanged: 0,
			failed: 0
		});
		expect(await matchResultRepository.count()).toBe(0);
	});

	it('should match every job once and skip unchanged inputs afterwards', async () => {
		const { profile } = await seed();
		expect(await recalculateMatches(NOW)).toMatchObject({ calculated: 2, unchanged: 0 });
		const results = await matchResultRepository.listByProfile(profile.id);
		expect(results).toHaveLength(2);
		expect(results[0].matchingVersion).toBe(MATCHING_VERSION);

		expect(await recalculateMatches(NOW)).toMatchObject({ calculated: 0, unchanged: 2 });
	});

	it('should recalculate when the profile, preferences or a job change', async () => {
		const { profile, first } = await seed();
		await recalculateMatches(NOW);
		const before = await matchResultRepository.findByJobAndProfile(first.id, profile.id);

		await jobRepository.update(first.id, {
			requirements: { skills: ['Go'], qualifications: [] }
		});
		expect(await recalculateMatches(NOW)).toMatchObject({ calculated: 1, unchanged: 1 });
		const after = await matchResultRepository.findByJobAndProfile(first.id, profile.id);
		expect(after?.id).toBe(before?.id);
		expect(after?.missingSkills).toEqual(['Go']);

		await jobPreferenceRepository.create(strip(makePreference({ excludedKeywords: ['backend'] })));
		expect(await recalculateMatches(NOW)).toMatchObject({ calculated: 2 });

		await candidateProfileRepository.update(profile.id, { yearsOfExperience: 4 });
		expect(await recalculateMatches(NOW)).toMatchObject({ calculated: 2 });
		const excluded = (await matchResultRepository.listByProfile(profile.id)).filter(
			(result) => result.exclusionReasons.length > 0
		);
		expect(excluded).toHaveLength(1);
	});
});
