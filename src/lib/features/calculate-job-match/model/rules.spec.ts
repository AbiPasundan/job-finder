import { describe, expect, it } from 'vitest';
import {
	evaluateEmploymentType,
	evaluateExperience,
	evaluateLocation,
	evaluateSalary,
	evaluateSkills,
	getCandidateExperience,
	getExclusionReasons,
	getRequiredYears,
	getRoleReason
} from './rules';
import { NOW, input, makeJob, makeProfile } from './test-data';

const ID = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1c01';
const work = (start: string, end: string | undefined, extra: object = {}) => ({
	id: ID,
	company: 'Acme',
	position: 'Developer',
	startDate: start,
	endDate: end,
	isCurrent: end === undefined,
	...extra
});

describe('skills', () => {
	it('should score the documented example: 3/4 required and 1/2 preferred is 70', () => {
		const result = evaluateSkills(
			makeProfile(),
			['JavaScript', 'React', 'HTML', 'CSS'],
			['TypeScript', 'Tailwind CSS']
		);
		expect(result.score).toBe(70);
		expect(result.matchedSkills).toEqual(['JavaScript', 'React', 'HTML', 'TypeScript']);
		expect(result.missingSkills).toEqual(['CSS', 'Tailwind CSS']);
	});

	it('should match aliases and ignore duplicates', () => {
		const result = evaluateSkills(makeProfile({ skillNames: ['JS', 'reactjs'] }), [
			'JavaScript',
			'React.js',
			'React'
		]);
		expect(result.score).toBe(100);
		expect(result.matchedSkills).toEqual(['JavaScript', 'React']);
	});

	it('should not treat similar but different skills as the same', () => {
		const result = evaluateSkills(makeProfile({ skillNames: ['Java', 'React', 'SQL'] }), [
			'JavaScript',
			'React Native',
			'PostgreSQL'
		]);
		expect(result.score).toBe(0);
	});

	it('should count project skills and leave a job without skills unknown', () => {
		const profile = makeProfile({
			skillNames: [],
			projects: [{ id: ID, name: 'Side project', skills: ['Svelte'] }]
		});
		expect(evaluateSkills(profile, ['Svelte']).score).toBe(100);
		const none = evaluateSkills(profile, []);
		expect(none.score).toBeNull();
		expect(none.warnings).toHaveLength(1);
	});

	it('should use preferred skills alone when no required skills are known', () => {
		const result = evaluateSkills(makeProfile(), [], ['TypeScript', 'Go']);
		expect(result.score).toBe(50);
		expect(result.warnings[0]).toMatch(/no required skills/);
	});
});

describe('experience', () => {
	it('should read stated years, preferring them over the title level', () => {
		expect(
			getRequiredYears(makeJob({ descriptionText: 'You have 3-5 years of experience.' }))
		).toBe(3);
		expect(
			getRequiredYears(
				makeJob({
					experienceLevel: 'SENIOR',
					descriptionText: '5+ years of professional experience'
				})
			)
		).toBe(5);
		expect(getRequiredYears(makeJob({ experienceLevel: 'SENIOR' }))).toBe(6);
		expect(getRequiredYears(makeJob())).toBeUndefined();
	});

	it('should count employment and freelance work, merge overlaps, and never count projects', () => {
		const profile = makeProfile({
			workExperiences: [
				work('2020-01', '2021-12'),
				work('2021-07', '2022-12', { employmentType: 'FREELANCE' }),
				work('2019-01', undefined, { isCurrent: false }) // no end date: unknown length
			],
			projects: [{ id: ID, name: 'Big project', skills: ['React'] }]
		});
		const experience = getCandidateExperience(profile, NOW);
		expect(experience.years).toBe(3);
		expect(experience.freelanceYears).toBe(1.5);
	});

	it('should score meets, exceeds, slightly below and significantly below', () => {
		const job = { descriptionText: '3+ years of experience' };
		const score = (years: number) =>
			evaluateExperience(input(job, { yearsOfExperience: years })).score;
		expect(score(3)).toBe(100);
		expect(score(10)).toBe(100);
		expect(score(2)).toBe(75);
		expect(score(0)).toBe(40);
	});

	it('should let relevant projects narrow a large gap but never reach "meets"', () => {
		const result = evaluateExperience(
			input(
				{ descriptionText: '5 years of experience' },
				{ yearsOfExperience: 1, projects: [{ id: ID, name: 'App', skills: ['React'] }] }
			)
		);
		expect(result.score).toBe(75);
		expect(result.positive.join()).toMatch(/personal project/);
	});

	it('should stay unknown without a requirement or candidate data, and flag professional experience', () => {
		expect(evaluateExperience(input({}, { yearsOfExperience: 2 })).score).toBeNull();
		expect(evaluateExperience(input({ experienceLevel: 'JUNIOR' })).score).toBeNull();
		const strict = evaluateExperience(
			input({ descriptionText: '2 years of professional experience' }, { yearsOfExperience: 2 })
		);
		expect(strict.warnings[0]).toMatch(/personal projects may not count/);
	});
});

describe('location and eligibility', () => {
	const remoteOnly = (raw: string, country: string) => ({
		location: { raw, country, isWorldwide: false }
	});

	it('should accept worldwide remote jobs', () => {
		expect(evaluateLocation(input())).toMatchObject({ score: 100, eligibility: 'ELIGIBLE' });
	});

	it('should mark a country-restricted remote job ineligible for another country', () => {
		expect(evaluateLocation(input(remoteOnly('US Only', 'United States')))).toMatchObject({
			score: 0,
			eligibility: 'NOT_ELIGIBLE'
		});
		expect(
			evaluateLocation(
				input(remoteOnly('USA Only', 'United States'), { location: { country: 'USA' } })
			)
		).toMatchObject({ score: 100, eligibility: 'ELIGIBLE' });
	});

	it('should keep unclear cases unknown instead of eligible', () => {
		const region = evaluateLocation(input({ location: { raw: 'Asia Only', isWorldwide: false } }));
		expect(region).toMatchObject({ score: null, eligibility: 'UNKNOWN' });
		const noCountry = evaluateLocation(
			input(remoteOnly('US Only', 'United States'), { location: {} })
		);
		expect(noCountry).toMatchObject({ score: null, eligibility: 'UNKNOWN' });
		expect(evaluateLocation(input({ location: {} }))).toMatchObject({
			score: null,
			eligibility: 'UNKNOWN'
		});
	});

	it('should score same city, same country and relocation for on-site jobs', () => {
		const onsite = (city: string, country: string) => ({
			workMode: 'ONSITE' as const,
			location: { city, country, isWorldwide: false }
		});
		const jakarta = { location: { city: 'Jakarta', country: 'Indonesia' } };
		expect(evaluateLocation(input(onsite('Jakarta', 'Indonesia'), jakarta)).score).toBe(100);
		expect(evaluateLocation(input(onsite('Bandung', 'Indonesia'), jakarta)).score).toBe(90);
		expect(
			evaluateLocation(
				input(onsite('Berlin', 'Germany'), { ...jakarta, targetCountries: ['Germany'] })
			)
		).toMatchObject({ score: 85, eligibility: 'REQUIRES_RELOCATION' });
		expect(evaluateLocation(input(onsite('Berlin', 'Germany'), jakarta))).toMatchObject({
			score: 0,
			eligibility: 'REQUIRES_RELOCATION'
		});
	});

	it('should read explicit work authorization and sponsorship statements', () => {
		const abroad = {
			workMode: 'ONSITE' as const,
			location: { city: 'Berlin', country: 'Germany', isWorldwide: false }
		};
		const noSponsor = evaluateLocation(
			input({
				...abroad,
				descriptionText:
					'You must be authorized to work in Germany. We do not offer visa sponsorship.'
			})
		);
		expect(noSponsor.eligibility).toBe('NOT_ELIGIBLE');
		const sponsor = evaluateLocation(
			input(
				{ ...abroad, descriptionText: 'Visa sponsorship is available.' },
				{ targetCountries: ['Germany'] }
			)
		);
		expect(sponsor.eligibility).toBe('REQUIRES_SPONSORSHIP');
	});
});

describe('employment type', () => {
	const score = (preferred: string[], type: string) =>
		evaluateEmploymentType(
			input({ employmentType: type as never }, { preferredEmploymentTypes: preferred as never })
		).score;

	it('should score preferred, compatible and other types', () => {
		expect(score(['FULL_TIME'], 'FULL_TIME')).toBe(100);
		expect(score(['FREELANCE'], 'CONTRACT')).toBe(75);
		expect(score(['FULL_TIME'], 'INTERNSHIP')).toBe(30);
	});

	it('should not penalise when no preference or no job type is known', () => {
		expect(score([], 'INTERNSHIP')).toBeNull();
		expect(score(['FULL_TIME'], 'UNKNOWN')).toBeNull();
	});

	it('should also use the job preferences', () => {
		const result = evaluateEmploymentType(
			input({ employmentType: 'CONTRACT' }, {}, { employmentTypes: ['CONTRACT'] })
		);
		expect(result.score).toBe(100);
	});
});

describe('salary', () => {
	const expectation = (min: number, period = 'YEAR', currency = 'USD') => ({
		salaryExpectation: { min, period: period as never, currency }
	});
	const offer = (
		min: number | undefined,
		max: number | undefined,
		period = 'YEAR',
		currency = 'USD'
	) => ({
		salary: { min, max, currency, period: period as never, isEstimated: false }
	});

	it('should score meets, overlaps and below', () => {
		expect(evaluateSalary(input(offer(90000, 120000), expectation(80000))).score).toBe(100);
		expect(evaluateSalary(input(offer(70000, 100000), expectation(80000))).score).toBe(75);
		expect(evaluateSalary(input(offer(50000, 60000), expectation(80000))).score).toBe(30);
	});

	it('should convert months and years but not hours, and never compare currencies', () => {
		expect(evaluateSalary(input(offer(7000, 8000, 'MONTH'), expectation(80000))).score).toBe(100);
		expect(evaluateSalary(input(offer(50, 60, 'HOUR'), expectation(80000))).score).toBeNull();
		const euros = evaluateSalary(input(offer(90000, 100000, 'YEAR', 'EUR'), expectation(80000)));
		expect(euros.score).toBeNull();
		expect(euros.warnings[0]).toMatch(/EUR/);
	});

	it('should leave salary out when either side is unknown', () => {
		expect(evaluateSalary(input({}, expectation(80000)))).toMatchObject({
			score: null,
			warnings: ['Salary information is unavailable.']
		});
		expect(evaluateSalary(input(offer(1, 2)))).toMatchObject({ score: null, warnings: [] });
	});
});

describe('hard filters', () => {
	it('should exclude explicit country and keyword exclusions and explicit ineligibility only', () => {
		const job = {
			location: { raw: 'Germany', country: 'Germany', isWorldwide: false },
			title: 'Crypto Developer'
		};
		const reasons = getExclusionReasons(
			input(job, {}, { excludedCountries: ['germany'], excludedKeywords: ['crypto'] }),
			'UNKNOWN'
		);
		expect(reasons).toHaveLength(2);
		expect(getExclusionReasons(input(job), 'UNKNOWN')).toEqual([]);
		expect(getExclusionReasons(input(), 'NOT_ELIGIBLE')).toHaveLength(1);
	});

	it('should exclude titles that match none of the target roles (MATCHING_RULES.md §20.2)', () => {
		const roles = { targetRoles: ['Backend Developer', ' '] };
		const sales = getExclusionReasons(
			input({ ...makeJob(), title: 'Account Executive' }, {}, roles),
			'UNKNOWN'
		);
		expect(sales).toEqual([
			'The job title matches none of your target roles (Backend Developer) or your skills.'
		]);
		const backend = input({ ...makeJob(), title: 'Senior Back-End Engineer' }, {}, roles);
		expect(getExclusionReasons(backend, 'UNKNOWN')).toEqual([]);
		expect(getRoleReason(backend)).toEqual([
			'The job title matches your target role "Backend Developer".'
		]);
		// Without target roles in preferences, the CV headline is used.
		const headline = input(
			{ ...makeJob(), title: 'Account Executive' },
			{ headline: 'Frontend Developer' }
		);
		expect(getExclusionReasons(headline, 'UNKNOWN')).toHaveLength(1);
		// Without target roles every title is allowed.
		expect(
			getExclusionReasons(input({ ...makeJob(), title: 'Account Executive' }), 'UNKNOWN')
		).toEqual([]);
	});
});
