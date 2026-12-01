import { describe, expect, it } from 'vitest';
import type { Application } from '#entities/application';
import type { Job } from '#entities/job';
import {
	DEFAULT_APPLICATION_QUERY,
	countApplications,
	queryApplications,
	type ApplicationQuery,
	type ApplicationRow
} from './application-query';

const NOW = Date.parse('2026-11-27T12:00:00.000Z');
const daysAgo = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

function row(
	id: string,
	status: Application['status'],
	appliedDaysAgo: number,
	job: Partial<Job>,
	updatedDaysAgo = appliedDaysAgo
): ApplicationRow {
	return {
		application: {
			id,
			jobId: `job-${id}`,
			status,
			appliedAt: daysAgo(appliedDaysAgo),
			events: [],
			createdAt: daysAgo(appliedDaysAgo),
			updatedAt: daysAgo(updatedDaysAgo)
		},
		job: { title: 'Developer', company: 'Acme', employmentType: 'FULL_TIME', ...job } as Job
	};
}

const rows = [
	row('a', 'APPLIED', 2, { title: 'Frontend Developer', company: 'Acme' }),
	row(
		'b',
		'INTERVIEW',
		20,
		{ title: 'Go Developer', company: 'Beta', employmentType: 'CONTRACT' },
		1
	),
	row('c', 'REJECTED', 60, { title: 'Designer', company: 'Cyan' })
];
const ids = (query: Partial<ApplicationQuery>) =>
	queryApplications(rows, { ...DEFAULT_APPLICATION_QUERY, ...query }, NOW).map(
		(r) => r.application.id
	);

describe('queryApplications', () => {
	it('should search job title and company', () => {
		expect(ids({ q: 'developer' })).toEqual(['b', 'a']);
		expect(ids({ q: 'CYAN' })).toEqual(['c']);
	});

	it('should filter by status, applied date and job type, and combine them', () => {
		expect(ids({ status: 'INTERVIEW' })).toEqual(['b']);
		expect(ids({ appliedWithinDays: 30 })).toEqual(['b', 'a']);
		expect(ids({ employmentType: 'CONTRACT' })).toEqual(['b']);
		expect(ids({ appliedWithinDays: 7, employmentType: 'CONTRACT' })).toEqual([]);
	});

	it('should sort by update, applied date and company', () => {
		expect(ids({})).toEqual(['b', 'a', 'c']);
		expect(ids({ sort: 'appliedNewest' })).toEqual(['a', 'b', 'c']);
		expect(ids({ sort: 'appliedOldest' })).toEqual(['c', 'b', 'a']);
		expect(ids({ sort: 'company' })).toEqual(['a', 'b', 'c']);
	});

	it('should count applications per status', () => {
		expect(countApplications(rows)).toEqual({
			APPLIED: 1,
			INTERVIEW: 1,
			OFFER: 0,
			REJECTED: 1,
			WITHDRAWN: 0
		});
	});
});
