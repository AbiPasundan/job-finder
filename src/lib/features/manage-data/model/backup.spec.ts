import { strToU8, zipSync } from 'fflate';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { applicationRepository } from '#entities/application';
import { candidateProfileRepository } from '#entities/candidate-profile';
import { jobRepository, jobSourceRecordRepository, type Job } from '#entities/job';
import { JOB_SOURCE_SLUGS, jobSourceRepository } from '#entities/job-source';
import { resumeRepository } from '#entities/resume';
import { db } from '#shared/lib/database';
import { createId } from '#shared/lib/id';
import { createJsonExport, createZipBackup } from './backup-export';
import { applyImport, planImport, readBackupFile } from './backup-import';

const T = '2026-11-20T10:00:00.000Z';

async function reset() {
	await db.delete();
	await db.open();
}

beforeEach(reset);

async function seed() {
	const [remoteOk] = (await jobSourceRepository.ensureDefaults()).filter(
		(s) => s.slug === 'remoteok'
	);
	const job = await jobRepository.create({
		title: 'Frontend Developer',
		company: 'Acme',
		description: '',
		location: {},
		workMode: 'REMOTE',
		employmentType: 'FULL_TIME',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: [], qualifications: [] },
		applicationUrl: 'https://jobs.example.com/1',
		status: 'APPLIED',
		isActive: true,
		firstCollectedAt: T,
		lastCollectedAt: T,
		sourceIds: [remoteOk.id],
		sourceRecordIds: [],
		deduplicationKey: 'acme|frontend developer|'
	} satisfies Omit<Job, 'id' | 'createdAt' | 'updatedAt'>);
	await jobSourceRecordRepository.create({
		jobId: job.id,
		sourceId: remoteOk.id,
		externalId: '1',
		originalUrl: 'https://jobs.example.com/1',
		rawData: {},
		collectedAt: T,
		lastSeenAt: T,
		contentHash: 'abc'
	});
	const resume = await resumeRepository.create({
		name: 'My CV',
		fileName: 'cv.pdf',
		fileType: 'PDF',
		fileSize: 4,
		fileBlob: new Blob([new Uint8Array([37, 80, 68, 70])], { type: 'application/pdf' }),
		analysisStatus: 'COMPLETED',
		version: 1,
		isActive: true
	});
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
		preferredEmploymentTypes: [],
		activeResumeId: resume.id
	});
	const application = await applicationRepository.create({
		jobId: job.id,
		status: 'APPLIED',
		resumeId: resume.id,
		notes: 'Sent',
		events: [{ id: createId(), type: 'APPLIED', date: T }]
	});
	return { remoteOk, job, resume, profile, application };
}

const file = (blob: Blob) => readBackupFile(blob);

describe('backup and restore', () => {
	it('should restore a ZIP backup on a fresh device, CV files and relationships included', async () => {
		const original = await seed();
		const backup = await createZipBackup();

		await reset();
		// The new device seeds its own sources with different ids.
		const [localRemoteOk] = (await jobSourceRepository.ensureDefaults()).filter(
			(s) => s.slug === 'remoteok'
		);
		expect(localRemoteOk.id).not.toBe(original.remoteOk.id);

		const plan = await planImport(await file(backup));
		expect(plan.metadata).toMatchObject({
			appName: 'Job Finder',
			formatVersion: 1,
			includesCvFiles: true
		});
		expect(plan.summary.jobs).toMatchObject({ add: 1, rejected: 0 });
		expect(plan.summary.resumes).toMatchObject({ add: 1 });
		expect(plan.summary.applications).toMatchObject({ add: 1 });
		expect(plan.problemCount).toBe(0);

		await applyImport(plan);
		const job = await jobRepository.getById(original.job.id);
		expect(job?.sourceIds).toEqual([localRemoteOk.id]);
		expect((await jobSourceRecordRepository.listByJob(original.job.id))[0].sourceId).toBe(
			localRemoteOk.id
		);
		const resume = await resumeRepository.getById(original.resume.id);
		expect([...new Uint8Array(await resume!.fileBlob.arrayBuffer())]).toEqual([37, 80, 68, 70]);
		expect(await applicationRepository.findByJob(original.job.id)).toMatchObject({
			notes: 'Sent',
			resumeId: original.resume.id
		});
		expect((await candidateProfileRepository.getActive())?.activeResumeId).toBe(original.resume.id);
	});

	it('should merge a restored job into the same posting collected again after a reset', async () => {
		const original = await seed();
		const backup = await createZipBackup();
		await reset();

		// The startup collection already stored the same posting under new ids, status NEW.
		const [remoteOk] = (await jobSourceRepository.ensureDefaults()).filter(
			(s) => s.slug === 'remoteok'
		);
		const recollected = await jobRepository.create({
			...(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)(original.job),
			status: 'NEW',
			sourceIds: [remoteOk.id]
		});
		await jobSourceRecordRepository.create({
			jobId: recollected.id,
			sourceId: remoteOk.id,
			externalId: '1',
			originalUrl: 'https://jobs.example.com/1',
			rawData: {},
			collectedAt: T,
			lastSeenAt: T,
			contentHash: 'abc'
		});

		const plan = await planImport(await file(backup));
		expect(plan.summary.jobs).toMatchObject({ add: 0, update: 1 });
		expect(plan.summary.jobSourceRecords.add).toBe(0);
		await applyImport(plan);

		expect(await jobRepository.count()).toBe(1);
		expect(await jobSourceRecordRepository.count()).toBe(1);
		const merged = await jobRepository.getById(recollected.id);
		// The user's status from the backup comes back on the existing job.
		expect(merged).toMatchObject({ status: 'APPLIED', sourceIds: [remoteOk.id] });
		expect((await applicationRepository.findByJob(recollected.id))?.notes).toBe('Sent');
	});

	it('should import a JSON export without CV files and say so', async () => {
		const original = await seed();
		const backup = await createJsonExport();
		await reset();

		const plan = await planImport(await file(backup));
		expect(plan.metadata.includesCvFiles).toBe(false);
		expect(plan.summary.resumes).toMatchObject({ add: 0, rejected: 1 });
		expect(plan.problems[0]).toMatch(/use a ZIP backup/);
		await applyImport(plan);
		// References to the missing CV are cleared instead of pointing nowhere.
		expect((await candidateProfileRepository.getActive())?.activeResumeId).toBeUndefined();
		expect((await applicationRepository.findByJob(original.job.id))?.resumeId).toBeUndefined();
	});

	it('should merge without overwriting newer data on this device', async () => {
		const original = await seed();
		const backup = await file(await createZipBackup());

		// Unchanged data is recognised as such.
		const same = await planImport(backup);
		expect(same.summary.jobs).toMatchObject({ unchanged: 1, add: 0, update: 0 });

		// A newer local edit is kept; the backup's older copy is not written.
		await applicationRepository.update(original.application.id, { notes: 'Edited later' });
		const plan = await planImport(backup);
		expect(plan.summary.applications).toMatchObject({ keptLocal: 1, update: 0 });
		await applyImport(plan);
		expect((await applicationRepository.getById(original.application.id))?.notes).toBe(
			'Edited later'
		);
	});

	it('should update records the backup holds in a newer version', async () => {
		const original = await seed();
		await jobRepository.update(original.job.id, { title: 'Senior Frontend Developer' });
		const backup = await file(await createZipBackup());
		await db.table('jobs').update(original.job.id, { title: 'Old', updatedAt: T });

		const plan = await planImport(backup);
		expect(plan.summary.jobs).toMatchObject({ update: 1 });
		await applyImport(plan);
		expect((await jobRepository.getById(original.job.id))?.title).toBe('Senior Frontend Developer');
	});

	it('should keep the existing profile and reject orphans and duplicates', async () => {
		await seed();
		const payload = JSON.parse(await (await createJsonExport()).text());
		await reset();
		await candidateProfileRepository.create({
			...payload.data.candidateProfiles[0],
			id: undefined,
			fullName: 'Local'
		});
		payload.data.jobs.push(payload.data.jobs[0]);
		payload.data.applications[0].jobId = createId();

		const plan = await planImport({ payload, cvFiles: new Map() });
		expect(plan.summary.candidateProfiles).toMatchObject({ keptLocal: 1, add: 0 });
		expect(plan.summary.jobs).toMatchObject({ add: 1, rejected: 1 });
		expect(plan.summary.applications).toMatchObject({ rejected: 1 });
		expect(plan.problems.join('\n')).toMatch(/appears more than once/);
		expect(plan.problems.join('\n')).toMatch(/its job is neither in the backup nor on this device/);
	});

	it('should reject files that are not valid backups', async () => {
		await expect(file(new Blob(['not json']))).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
		await expect(planImport({ payload: { hello: 1 }, cvFiles: new Map() })).rejects.toMatchObject({
			userMessage: 'This file is not a Job Finder backup or it is damaged.'
		});
		const future = {
			metadata: { appName: 'Job Finder', formatVersion: 99, exportedAt: T, appVersion: '9' },
			data: {}
		};
		await expect(planImport({ payload: future, cvFiles: new Map() })).rejects.toMatchObject({
			userMessage: expect.stringMatching(/newer version/)
		});
		const zipWithoutBackup = new Blob([zipSync({ 'other.txt': strToU8('x') })]);
		await expect(file(zipWithoutBackup)).rejects.toMatchObject({
			userMessage: 'This ZIP file does not contain a Job Finder backup.'
		});
		const damagedZip = new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])]);
		await expect(file(damagedZip)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
	});

	it('should write nothing when any record fails during the import', async () => {
		await seed();
		const backup = await file(await createZipBackup());
		await reset();
		const plan = await planImport(backup);
		// Applications are written after jobs, CV files and profiles: all of those must roll back.
		vi.spyOn(applicationRepository, 'bulkPut').mockRejectedValueOnce(new Error('disk full'));

		await expect(applyImport(plan)).rejects.toThrow('disk full');
		expect(await jobRepository.count()).toBe(0);
		expect(await resumeRepository.count()).toBe(0);
		expect(await candidateProfileRepository.count()).toBe(0);
		vi.restoreAllMocks();
	});

	it('should re-check the backup against data that changed after the preview', async () => {
		const original = await seed();
		const backup = await file(await createZipBackup());
		await reset();
		const preview = await planImport(backup);
		expect(preview.summary.jobs.add).toBe(1);

		// A collection stores the same posting while the user reads the preview.
		const [remoteOk] = (await jobSourceRepository.ensureDefaults()).filter(
			(s) => s.slug === 'remoteok'
		);
		const recollected = await jobRepository.create({
			...(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest)(original.job),
			status: 'NEW',
			sourceIds: [remoteOk.id]
		});
		await jobSourceRecordRepository.create({
			jobId: recollected.id,
			sourceId: remoteOk.id,
			externalId: '1',
			originalUrl: 'https://jobs.example.com/1',
			rawData: {},
			collectedAt: T,
			lastSeenAt: T,
			contentHash: 'abc'
		});

		await applyImport(preview);
		expect(await jobRepository.count()).toBe(1);
		expect((await jobRepository.getById(recollected.id))?.status).toBe('APPLIED');
	});

	it('should keep the company lists of company-board sources in a backup (D27)', async () => {
		const greenhouse = (await jobSourceRepository.ensureDefaults()).find(
			(source) => source.slug === 'greenhouse'
		)!;
		const companies = [{ token: 'gitlab', name: 'GitLab' }];
		await jobSourceRepository.update(greenhouse.id, {
			configuration: { ...greenhouse.configuration, companies }
		});
		const exported = await (await createJsonExport()).text();
		await reset();

		await applyImport(
			await planImport(await file(new Blob([exported], { type: 'application/json' })))
		);
		const restored = await jobSourceRepository.findBySlug('greenhouse');
		expect(restored?.configuration.companies).toEqual(companies);
	});

	it('should restore a backup made before M15 and seed the newer sources (D18, D22)', async () => {
		await seed();
		const exported = JSON.parse(await (await createJsonExport()).text());
		const sources = exported.data.jobSources as { slug: string }[];
		expect(sources.map((source) => source.slug)).toEqual(expect.arrayContaining(['jobicy']));
		// A pre-M15 backup holds only the six original sources.
		exported.data.jobSources = sources.filter(
			(source) =>
				!['jobicy', 'arbeitnow', 'remotive', 'himalayas', 'greenhouse', 'lever', 'ashby'].includes(
					source.slug
				)
		);
		await reset();

		const plan = await planImport(
			await file(new Blob([JSON.stringify(exported)], { type: 'application/json' }))
		);
		// Every source is matched by slug; none is rejected for being unknown or missing. The
		// freshly seeded sources were never edited, so the backup's settings are restored.
		expect(plan.summary.jobSources).toMatchObject({ update: 6, rejected: 0 });
		await applyImport(plan);
		const restored = await jobSourceRepository.ensureDefaults();
		expect(restored.map((source) => source.slug)).toEqual([...JOB_SOURCE_SLUGS]);
		expect(restored.find((source) => source.slug === 'arbeitnow')?.isEnabled).toBe(false);
	});
});
