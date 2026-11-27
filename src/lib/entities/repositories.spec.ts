import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '#shared/lib/database';
import { createId } from '#shared/lib/id';
import { applicationRepository } from './application';
import { candidateProfileRepository } from './candidate-profile';
import { collectionErrorRepository, collectionRunRepository } from './collection-run';
import { jobRepository, jobSourceRecordRepository, type Job } from './job';
import { jobPreferenceRepository } from './job-preference';
import { jobSourceRepository } from './job-source';
import { matchResultRepository } from './match-result';
import { resumeRepository } from './resume';

const NOW = '2026-11-21T08:00:00.000Z';

const jobInput = (overrides: Partial<Job> = {}) => ({
	title: 'Frontend Developer',
	company: 'Acme',
	description: '',
	location: { country: 'Indonesia' },
	workMode: 'REMOTE' as const,
	employmentType: 'FULL_TIME' as const,
	experienceLevel: 'MID_LEVEL' as const,
	requirements: { skills: ['svelte'], qualifications: [] },
	applicationUrl: 'https://example.com/jobs/1',
	canonicalUrl: 'https://example.com/jobs/1',
	status: 'NEW' as const,
	isActive: true,
	firstCollectedAt: NOW,
	lastCollectedAt: NOW,
	sourceIds: [],
	sourceRecordIds: [],
	deduplicationKey: 'acme|frontend developer|indonesia',
	...overrides
});

const profileInput = {
	fullName: 'Test Candidate',
	location: {},
	education: [],
	skills: [{ name: 'Svelte', normalizedName: 'svelte' }],
	languages: [],
	workExperiences: [],
	targetRoles: [],
	targetCountries: [],
	preferredWorkModes: [],
	preferredEmploymentTypes: []
};

const matchInput = (jobId: string, profileId: string) => ({
	jobId,
	profileId,
	score: 80,
	categoryScores: { skills: 90, experience: 70, location: 100, employmentType: 100, salary: null },
	confidence: {
		score: 90,
		level: 'HIGH' as const,
		evaluatedCategories: ['skills' as const, 'experience' as const],
		unknownCategories: ['salary' as const]
	},
	recommendation: 'GOOD_MATCH' as const,
	eligibilityStatus: 'UNKNOWN' as const,
	exclusionReasons: [],
	matchedSkills: ['svelte'],
	missingSkills: [],
	positiveReasons: [],
	negativeReasons: [],
	warnings: [],
	matchingVersion: '1.0.0',
	inputHash: 'abc',
	profileUpdatedAt: NOW,
	calculatedAt: NOW
});

const runInput = {
	status: 'COMPLETED' as const,
	startedAt: NOW,
	sourceIds: [],
	statistics: {
		totalSources: 1,
		successfulSources: 1,
		failedSources: 0,
		jobsFound: 0,
		jobsCreated: 0,
		jobsUpdated: 0,
		duplicatesSkipped: 0
	},
	errors: []
};

beforeEach(async () => {
	await db.delete();
	await db.open();
});

describe('entity repositories', () => {
	it('should persist a job and find it by its deduplication keys', async () => {
		const job = await jobRepository.create(jobInput());

		expect(await jobRepository.getById(job.id)).toEqual(job);
		expect(await jobRepository.findByDeduplicationKey(job.deduplicationKey)).toEqual([job]);
		expect(await jobRepository.findByCanonicalUrl('https://example.com/jobs/1')).toEqual([job]);
	});

	it('should reject a job with an unsafe application URL', async () => {
		await expect(
			jobRepository.create(jobInput({ applicationUrl: 'javascript:alert(1)' }))
		).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
		expect(await jobRepository.count()).toBe(0);
	});

	it('should look up source records by source and external id, and cascade on job removal', async () => {
		const job = await jobRepository.create(jobInput());
		const sourceId = createId();
		const record = await jobSourceRecordRepository.create({
			jobId: job.id,
			sourceId,
			externalId: 'ext-1',
			originalUrl: 'https://remoteok.com/jobs/1',
			rawData: { title: 'Frontend Developer' },
			collectedAt: NOW,
			lastSeenAt: NOW,
			contentHash: 'abc'
		});

		expect(await jobSourceRecordRepository.findBySourceAndExternalId(sourceId, 'ext-1')).toEqual(
			record
		);
		expect(await jobSourceRecordRepository.listByJob(job.id)).toEqual([record]);

		await jobRepository.remove(job.id);
		expect(await jobSourceRecordRepository.count()).toBe(0);
	});

	it('should keep one application per job and block removing an applied job', async () => {
		const job = await jobRepository.create(jobInput());
		const application = await applicationRepository.create({
			jobId: job.id,
			status: 'APPLIED',
			events: [{ id: createId(), type: 'APPLIED', date: NOW }]
		});

		expect(await applicationRepository.findByJob(job.id)).toEqual(application);
		await expect(
			applicationRepository.create({ jobId: job.id, status: 'APPLIED', events: [] })
		).rejects.toMatchObject({ code: 'CONFLICT' });
		await expect(jobRepository.remove(job.id)).rejects.toMatchObject({ code: 'CONFLICT' });
		expect(await jobRepository.getById(job.id)).toBeDefined();
	});

	it('should store the latest match per job and profile', async () => {
		const job = await jobRepository.create(jobInput());
		const profile = await candidateProfileRepository.create(profileInput);
		const match = await matchResultRepository.create(matchInput(job.id, profile.id));

		expect(await matchResultRepository.findByJobAndProfile(job.id, profile.id)).toEqual(match);
		expect(await matchResultRepository.listByProfile(profile.id)).toEqual([match]);
		await expect(
			matchResultRepository.create(matchInput(job.id, profile.id))
		).rejects.toMatchObject({ code: 'CONFLICT' });
		await expect(
			matchResultRepository.create({ ...matchInput(job.id, profile.id), score: 101 })
		).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
	});

	it('should return the most recently updated profile and preference as active', async () => {
		expect(await candidateProfileRepository.getActive()).toBeUndefined();
		const profile = await candidateProfileRepository.create(profileInput);
		expect(await candidateProfileRepository.getActive()).toEqual(profile);

		const preference = await jobPreferenceRepository.create({
			targetRoles: ['Frontend Developer'],
			targetCountries: [],
			excludedCountries: [],
			workModes: ['REMOTE'],
			employmentTypes: [],
			experienceLevels: [],
			requiredSkills: [],
			preferredSkills: [],
			excludedKeywords: [],
			minimumMatchScore: 60,
			includeUnknownInformation: true
		});
		expect(await jobPreferenceRepository.getActive()).toEqual(preference);
		await expect(
			jobPreferenceRepository.update(preference.id, { minimumMatchScore: 150 })
		).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
	});

	it('should persist the CV file as a Blob and detach it from the profile on removal', async () => {
		const resume = await resumeRepository.create({
			name: 'My CV',
			fileName: 'cv.pdf',
			fileType: 'PDF',
			fileSize: 3,
			fileBlob: new Blob(['pdf'], { type: 'application/pdf' }),
			analysisStatus: 'PENDING',
			version: 1,
			isActive: true
		});
		const stored = await resumeRepository.getById(resume.id);
		expect(await stored?.fileBlob.text()).toBe('pdf');
		expect(await resumeRepository.listByVersion()).toHaveLength(1);

		const profile = await candidateProfileRepository.create({
			...profileInput,
			activeResumeId: resume.id
		});
		await resumeRepository.remove(resume.id);
		expect((await candidateProfileRepository.getById(profile.id))?.activeResumeId).toBeUndefined();
	});

	it('should find a source by slug and enforce unique slugs', async () => {
		const source = {
			name: 'Remote OK',
			slug: 'remoteok' as const,
			status: 'ACTIVE' as const,
			isEnabled: true,
			configuration: { searchKeywords: [], locations: [] }
		};
		const created = await jobSourceRepository.create(source);

		expect(await jobSourceRepository.findBySlug('remoteok')).toEqual(created);
		await expect(jobSourceRepository.create(source)).rejects.toMatchObject({ code: 'CONFLICT' });
	});

	it('should list runs newest first and remove their errors with them', async () => {
		const older = await collectionRunRepository.create(runInput);
		const newer = await collectionRunRepository.create({
			...runInput,
			startedAt: '2026-11-21T09:00:00.000Z'
		});
		await collectionErrorRepository.create({
			collectionRunId: older.id,
			sourceId: createId(),
			message: 'Request timed out',
			occurredAt: NOW,
			recoverable: true
		});

		expect((await collectionRunRepository.listRecent(1)).map((run) => run.id)).toEqual([newer.id]);
		expect(await collectionErrorRepository.listByRun(older.id)).toHaveLength(1);

		await collectionRunRepository.remove(older.id);
		expect(await collectionErrorRepository.count()).toBe(0);
	});
});
