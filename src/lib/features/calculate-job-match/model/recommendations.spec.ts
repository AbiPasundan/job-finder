import { describe, expect, it } from 'vitest';
import type { MatchResult } from '#entities/match-result';
import type { JobStatus } from '#shared/types';
import { selectRecommendations, type RecommendableJob } from './recommendations';

const result = (jobId: string, score: number | null, extra: Partial<MatchResult> = {}) =>
	({
		jobId,
		score,
		exclusionReasons: [],
		eligibilityStatus: 'UNKNOWN',
		confidence: { level: 'MEDIUM' },
		matchedSkills: ['React'],
		...extra
	}) as MatchResult;

const statuses = new Map<string, RecommendableJob>(
	(
		[
			['a', 'NEW'],
			['b', 'SAVED'],
			['c', 'NEW'],
			['d', 'NOT_INTERESTED'],
			['e', 'NEW'],
			['f', 'NEW']
		] as [string, JobStatus][]
	).map(([id, status]) => [id, { status }])
);

describe('selectRecommendations', () => {
	const results = [
		result('a', 72),
		result('b', 90),
		result('c', 69),
		result('d', 95),
		result('e', 88, { exclusionReasons: ['Excluded keyword'] }),
		result('f', 99, { eligibilityStatus: 'NOT_ELIGIBLE' }),
		result('g', 99), // job no longer exists
		result('a2', null)
	];

	it('should keep good, eligible, open matches above the default threshold, best first', () => {
		expect(selectRecommendations(results, statuses).map((r) => r.jobId)).toEqual(['b', 'a']);
	});

	it('should use the minimum score from the preferences', () => {
		expect(
			selectRecommendations(results, statuses, {
				minimumMatchScore: 80,
				includeUnknownInformation: true
			}).map((r) => r.jobId)
		).toEqual(['b']);
		// 0 is a real choice: every open, scored, eligible match.
		expect(
			selectRecommendations(results, statuses, {
				minimumMatchScore: 0,
				includeUnknownInformation: true
			}).map((r) => r.jobId)
		).toEqual(['b', 'a', 'c']);
	});

	it('should leave out unknown eligibility and low confidence when the user asks', () => {
		const strict = [
			result('a', 80, { eligibilityStatus: 'ELIGIBLE' }),
			result('b', 90),
			result('c', 85, { eligibilityStatus: 'ELIGIBLE', confidence: { level: 'LOW' } as never })
		];
		expect(
			selectRecommendations(strict, statuses, {
				minimumMatchScore: 70,
				includeUnknownInformation: false
			}).map((r) => r.jobId)
		).toEqual(['a']);
	});

	it('should leave out jobs that share no skill with the candidate', () => {
		// A remote job with no recognised skills can score 100 on location alone.
		const noSkills = [result('a', 100, { matchedSkills: [] }), result('b', 75)];
		expect(selectRecommendations(noSkills, statuses).map((r) => r.jobId)).toEqual(['b']);
	});

	it('should not count soft skills as a shared skill', () => {
		const soft = [
			result('a', 100, { matchedSkills: ['Communication', 'Leadership'] }),
			result('b', 75, { matchedSkills: ['Communication', 'React'] })
		];
		expect(selectRecommendations(soft, statuses).map((r) => r.jobId)).toEqual(['b']);
	});

	it('should leave out expired jobs', () => {
		const now = Date.parse('2026-12-01T12:00:00.000Z');
		const jobs = new Map<string, RecommendableJob>([
			['a', { status: 'NEW', expiresAt: '2026-11-30T23:59:59.000Z' }],
			['b', { status: 'NEW', expiresAt: '2026-12-31T23:59:59.000Z' }]
		]);
		const results = [result('a', 90), result('b', 80)];
		expect(selectRecommendations(results, jobs, undefined, now).map((r) => r.jobId)).toEqual(['b']);
	});
});
