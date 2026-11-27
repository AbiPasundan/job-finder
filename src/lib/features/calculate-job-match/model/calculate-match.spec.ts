import { describe, expect, it } from 'vitest';
import {
	calculateConfidence,
	calculateMatch,
	classifyMatch,
	weightedScore
} from './calculate-match';
import { MATCHING_VERSION } from './matching-config';
import { input } from './test-data';

const ALL_UNKNOWN = {
	skills: null,
	experience: null,
	location: null,
	employmentType: null,
	salary: null
};

describe('scoring', () => {
	it('should reproduce the documented weighted example (89.5 rounds to 90)', () => {
		expect(
			weightedScore({ skills: 90, experience: 80, location: 100, employmentType: 100, salary: 70 })
		).toBe(90);
	});

	it('should renormalize the weights of the categories that were evaluated', () => {
		// (80×0.35 + 60×0.20) / 0.55 = 72.7
		expect(weightedScore({ ...ALL_UNKNOWN, skills: 80, experience: 60 })).toBe(73);
	});

	it('should give no score, not a fake one, when nothing could be evaluated', () => {
		expect(weightedScore(ALL_UNKNOWN)).toBeNull();
		expect(calculateConfidence(ALL_UNKNOWN)).toMatchObject({ score: 0, level: 'LOW' });
	});

	it('should keep scores within 0–100', () => {
		expect(
			weightedScore({
				skills: 100,
				experience: 100,
				location: 100,
				employmentType: 100,
				salary: 100
			})
		).toBe(100);
		expect(
			weightedScore({ skills: 0, experience: 0, location: 0, employmentType: 0, salary: 0 })
		).toBe(0);
	});

	it('should classify at the documented boundaries', () => {
		expect([100, 85, 84, 70, 69, 50, 49, 0].map(classifyMatch)).toEqual([
			'EXCELLENT_MATCH',
			'EXCELLENT_MATCH',
			'GOOD_MATCH',
			'GOOD_MATCH',
			'POTENTIAL_MATCH',
			'POTENTIAL_MATCH',
			'LOW_MATCH',
			'LOW_MATCH'
		]);
	});

	it('should compute confidence from evaluated weight (skills + experience + location = 75)', () => {
		expect(
			calculateConfidence({ ...ALL_UNKNOWN, skills: 50, experience: 50, location: 50 })
		).toEqual({
			score: 75,
			level: 'MEDIUM',
			evaluatedCategories: ['skills', 'experience', 'location'],
			unknownCategories: ['employmentType', 'salary']
		});
	});
});

describe('calculateMatch', () => {
	it('should combine the categories into an explained, versioned result', () => {
		const result = calculateMatch(input());
		// Skills 3/4 = 75 and worldwide location 100; experience, employment and salary are unknown:
		// (75×0.35 + 100×0.20) / 0.55 = 84.1.
		expect(result).toMatchObject({
			score: 84,
			recommendation: 'GOOD_MATCH',
			eligibilityStatus: 'ELIGIBLE',
			categoryScores: {
				skills: 75,
				experience: null,
				location: 100,
				employmentType: null,
				salary: null
			},
			confidence: { score: 55, level: 'LOW' },
			matchedSkills: ['JavaScript', 'React', 'HTML'],
			missingSkills: ['CSS'],
			exclusionReasons: [],
			matchingVersion: MATCHING_VERSION
		});
		expect(result.positiveReasons).toContain('The job accepts candidates worldwide.');
		expect(result.warnings).toContain('The listing does not specify the experience it requires.');
	});

	it('should be deterministic and keep eligibility warnings next to a high score', () => {
		const job = { location: { raw: 'US Only', country: 'United States', isWorldwide: false } };
		const first = calculateMatch(input(job));
		expect(calculateMatch(input(job))).toEqual(first);
		expect(first.eligibilityStatus).toBe('NOT_ELIGIBLE');
		expect(first.exclusionReasons).toHaveLength(1);
	});

	it('should change the input hash only when a relevant input changes', () => {
		const base = calculateMatch(input()).inputHash;
		expect(
			calculateMatch(input({ lastCollectedAt: '2026-11-28T00:00:00.000Z', status: 'SAVED' }))
				.inputHash
		).toBe(base);
		expect(calculateMatch(input({ title: 'Senior Frontend Developer' })).inputHash).not.toBe(base);
		expect(calculateMatch(input({}, { updatedAt: '2026-11-28T00:00:00.000Z' })).inputHash).not.toBe(
			base
		);
	});
});
