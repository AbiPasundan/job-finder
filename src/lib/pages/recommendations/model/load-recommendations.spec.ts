import { beforeEach, describe, expect, it } from 'vitest';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository, type Job } from '#entities/job';
import { matchResultRepository } from '#entities/match-result';
import type { EntityInput } from '#shared/lib/database';
import { db } from '#shared/lib/database';
import { loadRecommendations } from './load-recommendations';

const NOW = '2026-11-27T12:00:00.000Z';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

const job = (title: string, status: Job['status'] = 'NEW') =>
	jobRepository.create({
		title,
		company: 'Acme',
		description: '',
		location: {},
		workMode: 'REMOTE',
		employmentType: 'FULL_TIME',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: [], qualifications: [] },
		applicationUrl: 'https://jobs.example.com/1',
		status,
		isActive: true,
		firstCollectedAt: NOW,
		lastCollectedAt: NOW,
		sourceIds: [],
		sourceRecordIds: [],
		deduplicationKey: `acme|${title}|`
	} satisfies EntityInput<Job>);

const profile = () =>
	candidateProfileRepository.create({
		fullName: 'Jane',
		location: {},
		education: [],
		skills: [],
		languages: [],
		workExperiences: [],
		targetRoles: [],
		targetCountries: [],
		preferredWorkModes: [],
		preferredEmploymentTypes: []
	});

const match = (jobId: string, profileId: string, score: number) =>
	matchResultRepository.create({
		jobId,
		profileId,
		score,
		categoryScores: {
			skills: score,
			experience: null,
			location: null,
			employmentType: null,
			salary: null
		},
		confidence: { score: 35, level: 'LOW', evaluatedCategories: ['skills'], unknownCategories: [] },
		recommendation: 'GOOD_MATCH',
		eligibilityStatus: 'UNKNOWN',
		exclusionReasons: [],
		matchedSkills: ['React'],
		missingSkills: [],
		positiveReasons: [],
		negativeReasons: [],
		warnings: [],
		matchingVersion: '1.0.0',
		inputHash: 'x',
		profileUpdatedAt: NOW,
		calculatedAt: NOW
	});

describe('loadRecommendations', () => {
	it('should report missing profile and jobs', async () => {
		expect(await loadRecommendations()).toEqual({
			hasProfile: false,
			totalJobs: 0,
			scoredCount: 0,
			minimumScore: 85,
			recommendations: []
		});
	});

	it('should list every recommended job, best first, beyond the dashboard limit', async () => {
		const { id: profileId } = await profile();
		for (let i = 0; i < 7; i += 1) await match((await job(`Job ${i}`)).id, profileId, 86 + i);
		await match((await job('Weak')).id, profileId, 40);
		await match((await job('Closed', 'NOT_INTERESTED')).id, profileId, 99);

		const data = await loadRecommendations();
		expect(data).toMatchObject({ hasProfile: true, totalJobs: 9, scoredCount: 9 });
		expect(data.recommendations.map((r) => r.job.title)).toEqual([
			'Job 6',
			'Job 5',
			'Job 4',
			'Job 3',
			'Job 2',
			'Job 1',
			'Job 0'
		]);
	});
});
