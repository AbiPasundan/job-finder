import { beforeEach, describe, expect, it } from 'vitest';
import { applicationRepository } from '#entities/application';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository, type Job } from '#entities/job';
import { JOB_SOURCE_SLUGS } from '#entities/job-source';
import { matchResultRepository } from '#entities/match-result';
import type { EntityInput } from '#shared/lib/database';
import { db } from '#shared/lib/database';
import { createId } from '#shared/lib/id';
import { loadDashboard } from './load-dashboard';

const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

beforeEach(async () => {
	await db.delete();
	await db.open();
});

const job = (title: string, collectedDaysAgo: number, status: Job['status'] = 'NEW') =>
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
		firstCollectedAt: daysAgo(collectedDaysAgo),
		lastCollectedAt: daysAgo(collectedDaysAgo),
		sourceIds: [],
		sourceRecordIds: [],
		deduplicationKey: `acme|${title}|`
	} satisfies EntityInput<Job>);

describe('loadDashboard', () => {
	it('should show an empty overview without data', async () => {
		const data = await loadDashboard(NOW);
		expect(data).toMatchObject({
			totalJobs: 0,
			newJobs: 0,
			savedJobs: 0,
			activeApplications: 0,
			interviews: 0,
			hasProfile: false,
			recommendations: [],
			recentJobs: [],
			recentActivity: []
		});
		// Sources are seeded so their status can be shown.
		expect(data.sources).toHaveLength(JOB_SOURCE_SLUGS.length);
		expect(data.lastRun).toBeUndefined();
	});

	it('should count stored data and list the newest items', async () => {
		const old = await job('Old', 30);
		const saved = await job('Saved', 2, 'SAVED');
		const interviewing = await job('Interviewing', 3, 'INTERVIEW');
		const rejected = await job('Rejected', 40, 'REJECTED');
		const profile = await candidateProfileRepository.create({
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
		await applicationRepository.create({
			jobId: interviewing.id,
			status: 'INTERVIEW',
			events: [
				{ id: createId(), type: 'APPLIED', date: daysAgo(3) },
				{ id: createId(), type: 'INTERVIEW', date: daysAgo(1) }
			]
		});
		await applicationRepository.create({
			jobId: rejected.id,
			status: 'REJECTED',
			events: [{ id: createId(), type: 'REJECTED', date: daysAgo(20) }]
		});
		for (const [target, score] of [
			[old, 90],
			[saved, 75],
			[rejected, 95],
			[interviewing, 40]
		] as const) {
			await matchResultRepository.create({
				jobId: target.id,
				profileId: profile.id,
				score,
				categoryScores: {
					skills: score,
					experience: null,
					location: null,
					employmentType: null,
					salary: null
				},
				confidence: {
					score: 35,
					level: 'LOW',
					evaluatedCategories: ['skills'],
					unknownCategories: []
				},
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
				profileUpdatedAt: profile.updatedAt,
				calculatedAt: daysAgo(0)
			});
		}

		const data = await loadDashboard(NOW);
		expect(data).toMatchObject({
			totalJobs: 4,
			newJobs: 2,
			savedJobs: 1,
			activeApplications: 1,
			interviews: 1,
			hasProfile: true,
			recommendationCount: 2
		});
		// The rejected job scores highest but is closed; the 40% match is below the threshold.
		expect(data.recommendations.map((r) => r.job.title)).toEqual(['Old', 'Saved']);
		expect(data.recentJobs.map((j) => j.title)).toEqual([
			'Saved',
			'Interviewing',
			'Old',
			'Rejected'
		]);
		expect(data.recentActivity.map((a) => [a.event.type, a.job?.title])).toEqual([
			['INTERVIEW', 'Interviewing'],
			['APPLIED', 'Interviewing'],
			['REJECTED', 'Rejected']
		]);
	});
});
