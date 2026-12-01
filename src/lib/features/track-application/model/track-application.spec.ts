import { beforeEach, describe, expect, it } from 'vitest';
import { applicationRepository } from '#entities/application';
import { jobRepository, type Job } from '#entities/job';
import { db } from '#shared/lib/database';
import { fromDateInput, toDateInput } from './date-input';
import {
	recordApplication,
	setJobStatus,
	updateApplicationDetails,
	updateApplicationStatus
} from './track-application';

const DAY = '2026-11-20T12:00:00.000Z';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

function createJob(status: Job['status'] = 'SAVED') {
	return jobRepository.create({
		title: 'Frontend Developer',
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
		firstCollectedAt: DAY,
		lastCollectedAt: DAY,
		sourceIds: [],
		sourceRecordIds: [],
		deduplicationKey: 'acme|frontend developer|'
	});
}

const jobStatus = async (id: string) => (await jobRepository.getById(id))?.status;

describe('application tracking', () => {
	it('should record an application once and mark the job as applied', async () => {
		const job = await createJob();
		const application = await recordApplication(job, { appliedAt: DAY, notes: ' Sent CV v2 ' });

		expect(application).toMatchObject({
			jobId: job.id,
			status: 'APPLIED',
			appliedAt: DAY,
			notes: 'Sent CV v2',
			events: [expect.objectContaining({ type: 'APPLIED', date: DAY })]
		});
		expect(await jobStatus(job.id)).toBe('APPLIED');
		await expect(recordApplication(job, { appliedAt: DAY })).rejects.toMatchObject({
			code: 'CONFLICT'
		});
		expect(await applicationRepository.count()).toBe(1);
	});

	it('should move through stages, log events and keep the job status in sync', async () => {
		const job = await createJob();
		const { id } = await recordApplication(job, { appliedAt: DAY, notes: 'Keep me' });

		const interview = await updateApplicationStatus(id, 'INTERVIEW', {
			date: DAY,
			description: 'Tech call'
		});
		expect(await jobStatus(job.id)).toBe('INTERVIEW');
		expect(interview.events.at(-1)).toMatchObject({ type: 'INTERVIEW', description: 'Tech call' });

		await updateApplicationStatus(id, 'OFFER', { date: DAY });
		expect(await jobStatus(job.id)).toBe('APPLIED');
		const withdrawn = await updateApplicationStatus(id, 'WITHDRAWN', { date: DAY });
		expect(await jobStatus(job.id)).toBe('SAVED');

		expect(withdrawn.notes).toBe('Keep me');
		expect(withdrawn.events.map((event) => event.type)).toEqual([
			'APPLIED',
			'INTERVIEW',
			'OFFER',
			'WITHDRAWN'
		]);
		// Choosing the current status again changes nothing.
		expect((await updateApplicationStatus(id, 'WITHDRAWN', { date: DAY })).events).toHaveLength(4);
	});

	it('should update notes and date without touching status or history', async () => {
		const job = await createJob();
		const { id } = await recordApplication(job, { appliedAt: DAY });
		const updated = await updateApplicationDetails(id, {
			notes: 'Recruiter: Sam',
			appliedAt: '2026-11-21T12:00:00.000Z'
		});
		expect(updated).toMatchObject({ status: 'APPLIED', notes: 'Recruiter: Sam' });
		expect(updated.events).toHaveLength(1);
	});

	it('should set pre-application statuses only while no application exists', async () => {
		const job = await createJob('NEW');
		expect((await setJobStatus(job, 'INTERESTED')).status).toBe('INTERESTED');
		await recordApplication(job, { appliedAt: DAY });
		await expect(setJobStatus(job, 'NOT_INTERESTED')).rejects.toMatchObject({ code: 'CONFLICT' });
		expect(await jobStatus(job.id)).toBe('APPLIED');
	});

	it('should report a missing application', async () => {
		await expect(
			updateApplicationStatus('0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1d01', 'OFFER', { date: DAY })
		).rejects.toMatchObject({ code: 'NOT_FOUND' });
	});
});

describe('date inputs', () => {
	it('should round-trip a calendar day and reject invalid input', () => {
		const iso = fromDateInput('2026-11-20')!;
		expect(toDateInput(iso)).toBe('2026-11-20');
		expect(fromDateInput('')).toBeUndefined();
		expect(fromDateInput('20-11-2026')).toBeUndefined();
	});
});
