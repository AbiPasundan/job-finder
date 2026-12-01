import type { CandidateProfile } from '#entities/candidate-profile';
import {
	EMPLOYMENT_TYPE_LABELS,
	WORK_MODE_LABELS,
	matchJobTitle,
	formatLocation,
	resolveTargetRoles,
	type Job
} from '#entities/job';
import type { JobPreference } from '#entities/job-preference';
import type { EligibilityStatus } from '#entities/match-result';
import { getSkillLabel, isSoftSkill, normalizeSkill } from '#entities/skill';
import type { SalaryPeriod } from '#shared/types';
import {
	COMPATIBLE_EMPLOYMENT,
	EMPLOYMENT_SCORES,
	EXPERIENCE_SCORES,
	LEVEL_REQUIRED_YEARS,
	LOCATION_SCORES,
	SALARY_SCORES,
	SKILL_WEIGHTS,
	SLIGHT_GAP
} from './matching-config';

/** One category's verdict. `score: null` means it could not be evaluated. */
export interface CategoryEvaluation {
	score: number | null;
	positive: string[];
	negative: string[];
	warnings: string[];
}

export interface MatchingInput {
	job: Job;
	profile: CandidateProfile;
	preference?: JobPreference;
	/** Current time in ms, for open-ended ("current") work periods. */
	now: number;
}

const evaluation = (
	score: number | null,
	parts: Partial<Omit<CategoryEvaluation, 'score'>> = {}
): CategoryEvaluation => ({
	score,
	positive: parts.positive ?? [],
	negative: parts.negative ?? [],
	warnings: parts.warnings ?? []
});

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
const unique = <T>(values: T[]) => [...new Set(values)];
const jobText = (job: Job) => (job.descriptionText ?? job.description).toLowerCase();

// ---------------------------------------------------------------------------------------------
// Skills (MATCHING_RULES.md §4)

/** Normalized skills the candidate states, in the profile or in a personal project. */
export function candidateSkillKeys(profile: CandidateProfile): Set<string> {
	const fromProjects = (profile.projects ?? []).flatMap((project) => project.skills);
	return new Set(
		[...profile.skills.map((skill) => skill.normalizedName), ...fromProjects.map(normalizeSkill)]
			.filter(Boolean)
			.map(normalizeSkill)
	);
}

export interface SkillEvaluation extends CategoryEvaluation {
	matchedSkills: string[];
	missingSkills: string[];
}

/**
 * The collected listings name skills without saying which are required, so every skill they
 * mention is treated as required; `preferred` stays empty until the job data separates them.
 */
export function evaluateSkills(
	profile: CandidateProfile,
	required: string[],
	preferred: string[] = []
): SkillEvaluation {
	const owned = candidateSkillKeys(profile);
	const requiredKeys = unique(required.map(normalizeSkill));
	const preferredKeys = unique(preferred.map(normalizeSkill)).filter(
		(key) => !requiredKeys.includes(key)
	);
	const matchedRequired = requiredKeys.filter((key) => owned.has(key));
	const matchedPreferred = preferredKeys.filter((key) => owned.has(key));
	const label = (key: string) => getSkillLabel(key);
	const matchedSkills = [...matchedRequired, ...matchedPreferred].map(label);
	const missingSkills = [...requiredKeys, ...preferredKeys]
		.filter((key) => !owned.has(key))
		.map(label);

	if (requiredKeys.length === 0 && preferredKeys.length === 0) {
		return {
			...evaluation(null, { warnings: ['No recognised skills were found in this listing.'] }),
			matchedSkills,
			missingSkills
		};
	}

	const share = (matched: number, total: number) => (matched / total) * 100;
	let score: number;
	const warnings: string[] = [];
	if (requiredKeys.length === 0) {
		score = share(matchedPreferred.length, preferredKeys.length);
		warnings.push('The listing names no required skills; only preferred skills were compared.');
	} else if (preferredKeys.length === 0) {
		score = share(matchedRequired.length, requiredKeys.length);
	} else {
		score =
			share(matchedRequired.length, requiredKeys.length) * SKILL_WEIGHTS.required +
			share(matchedPreferred.length, preferredKeys.length) * SKILL_WEIGHTS.preferred;
	}

	const positive =
		matchedRequired.length > 0
			? [`Matches ${matchedRequired.length} of ${requiredKeys.length} skills the job mentions.`]
			: [];
	const negative =
		missingSkills.length > 0 ? [`Not found in your CV: ${missingSkills.join(', ')}.`] : [];
	return { ...evaluation(score, { positive, negative, warnings }), matchedSkills, missingSkills };
}

// ---------------------------------------------------------------------------------------------
// Experience (§5)

/** Month number of a `YYYY`, `YYYY-MM` or `YYYY-MM-DD` date; a bare year counts from January. */
function toMonth(date: string): number {
	const [year, month = '01'] = date.split('-');
	return Number(year) * 12 + Number(month) - 1;
}

/** Total months covered by the periods, counting overlapping months once. */
function coveredMonths(periods: [number, number][]): number {
	const sorted = periods.filter(([start, end]) => end >= start).sort((a, b) => a[0] - b[0]);
	let total = 0;
	let current: [number, number] | undefined;
	for (const [start, end] of sorted) {
		if (current && start <= current[1]) current[1] = Math.max(current[1], end);
		else {
			if (current) total += current[1] - current[0] + 1;
			current = [start, end];
		}
	}
	return current ? total + current[1] - current[0] + 1 : total;
}

export interface CandidateExperience {
	/** Years the candidate states or the dated work history covers; `undefined` when unknown. */
	years?: number;
	freelanceYears: number;
}

/**
 * Professional experience from the profile. Employment and freelance work count; personal
 * projects never add years, because they are not formal employment (§5.3).
 */
export function getCandidateExperience(
	profile: CandidateProfile,
	now: number
): CandidateExperience {
	const nowDate = new Date(now);
	const nowMonth = nowDate.getUTCFullYear() * 12 + nowDate.getUTCMonth();
	const periods = profile.workExperiences.flatMap((experience) => {
		if (!experience.startDate) return [];
		const end = experience.isCurrent
			? nowMonth
			: experience.endDate
				? toMonth(experience.endDate)
				: undefined;
		// A finished job without an end date has an unknown length and is not counted.
		if (end === undefined) return [];
		return [{ range: [toMonth(experience.startDate), end] as [number, number], experience }];
	});
	const freelance = periods.filter((p) => p.experience.employmentType === 'FREELANCE');
	const datedYears =
		periods.length > 0 ? coveredMonths(periods.map((p) => p.range)) / 12 : undefined;
	return {
		years: profile.yearsOfExperience ?? datedYears,
		freelanceYears: coveredMonths(freelance.map((p) => p.range)) / 12
	};
}

const YEARS_PATTERN =
	/(\d{1,2})\s*\+?\s*(?:(?:-|–|to)\s*\d{1,2}\s*)?\+?\s*years?['’]?\s+(?:of\s+)?(?:[a-z/-]+\s+){0,3}?experience/gi;

/**
 * Years of experience the job asks for: an explicit "N+ years of experience" in the text wins,
 * otherwise the seniority in the title. `undefined` when the listing says neither.
 */
export function getRequiredYears(job: Job): number | undefined {
	const stated = [...jobText(job).matchAll(YEARS_PATTERN)]
		.map((match) => Number(match[1]))
		.filter((years) => years >= 1 && years <= 20);
	if (stated.length > 0) return Math.max(...stated);
	return job.experienceLevel === 'UNKNOWN' ? undefined : LEVEL_REQUIRED_YEARS[job.experienceLevel];
}

const formatYears = (years: number) => plural(Math.round(years * 10) / 10, 'year');

export function evaluateExperience({ job, profile, now }: MatchingInput): CategoryEvaluation {
	const required = getRequiredYears(job);
	const candidate = getCandidateExperience(profile, now);
	const warnings: string[] = [];
	if (/\bprofessional (work )?experience\b/i.test(jobText(job))) {
		warnings.push(
			'The job asks for professional experience: personal projects may not count. Review this requirement.'
		);
	}
	if (required === undefined) {
		return evaluation(null, {
			warnings: [...warnings, 'The listing does not specify the experience it requires.']
		});
	}
	if (candidate.years === undefined) {
		return evaluation(null, {
			warnings: [
				...warnings,
				'Your profile has no years of experience or dated work history to compare.'
			]
		});
	}

	const positive: string[] = [];
	if (candidate.freelanceYears > 0) {
		positive.push(`Includes ${formatYears(candidate.freelanceYears)} of freelance work.`);
	}
	const gap = required - candidate.years;
	if (gap <= 0) {
		positive.push(
			`You meet the experience requirement (${formatYears(candidate.years)} for ${formatYears(required)}).`
		);
		return evaluation(EXPERIENCE_SCORES.meets, { positive, warnings });
	}

	const negative = [
		`The job asks for ${formatYears(required)} of experience; you have ${formatYears(candidate.years)}.`
	];
	if (gap <= Math.max(SLIGHT_GAP.years, required * SLIGHT_GAP.share)) {
		return evaluation(EXPERIENCE_SCORES.slightlyBelow, { positive, negative, warnings });
	}
	// Relevant personal projects narrow a large gap one step; they never count as employment.
	const jobSkills = new Set(job.requirements.skills.map(normalizeSkill));
	const relevantProjects = (profile.projects ?? []).filter((project) =>
		project.skills.some((skill) => jobSkills.has(normalizeSkill(skill)))
	);
	if (relevantProjects.length > 0) {
		positive.push(
			`${plural(relevantProjects.length, 'personal project')} show${relevantProjects.length === 1 ? 's' : ''} relevant skills.`
		);
		return evaluation(EXPERIENCE_SCORES.slightlyBelow, { positive, negative, warnings });
	}
	return evaluation(EXPERIENCE_SCORES.significantlyBelow, { positive, negative, warnings });
}

// ---------------------------------------------------------------------------------------------
// Location and eligibility (§6)

const COUNTRY_ALIASES: Record<string, string> = {
	us: 'united states',
	usa: 'united states',
	'u.s.': 'united states',
	'united states of america': 'united states',
	uk: 'united kingdom',
	'great britain': 'united kingdom'
};

/** Comparison form of a country name; `undefined` for blank input. */
export function countryKey(country: string | undefined): string | undefined {
	const key = country?.trim().toLowerCase();
	return key ? (COUNTRY_ALIASES[key] ?? key) : undefined;
}

const NO_SPONSORSHIP =
	/\b(?:no|not|unable to|cannot|can't|do not|does not|will not|won't)\s+(?:offer\s+|provide\s+)?(?:visa\s+)?sponsor(?:ship)?\b|\bwithout (?:visa )?sponsorship\b/i;
const SPONSORSHIP_AVAILABLE =
	/\bvisa sponsorship (?:is )?(?:available|offered|provided)\b|\bwe (?:offer|provide) visa sponsorship\b/i;
const AUTHORIZATION_REQUIRED =
	/\b(?:must|required to)\s+(?:be\s+)?(?:legally\s+)?(?:authori[sz]ed|eligible)\s+to\s+work\s+in\b/i;

export interface LocationEvaluation extends CategoryEvaluation {
	eligibility: EligibilityStatus;
}

/**
 * Location fit and eligibility, kept apart: eligibility is never inferred from "remote" alone,
 * and UNKNOWN is never shown as eligible (§6.3).
 */
export function evaluateLocation({ job, profile, preference }: MatchingInput): LocationEvaluation {
	const located = (
		score: number | null,
		eligibility: EligibilityStatus,
		parts: Partial<Omit<CategoryEvaluation, 'score'>> = {}
	): LocationEvaluation => ({ ...evaluation(score, parts), eligibility });

	const where = formatLocation(job.location);
	const candidateCountry = countryKey(profile.location.country);
	const jobCountry = countryKey(job.location.country);
	const text = jobText(job);
	const positive: string[] = [];
	const negative: string[] = [];

	const preferredModes = unique([...profile.preferredWorkModes, ...(preference?.workModes ?? [])]);
	if (job.workMode !== 'UNKNOWN' && preferredModes.length > 0) {
		if (preferredModes.includes(job.workMode)) {
			positive.push(`${WORK_MODE_LABELS[job.workMode]} matches your preferred work mode.`);
		} else {
			negative.push(
				`The job is ${WORK_MODE_LABELS[job.workMode].toLowerCase()}, which you did not select as a preferred work mode.`
			);
		}
	}

	if (job.location.isWorldwide) {
		positive.push('The job accepts candidates worldwide.');
		return located(LOCATION_SCORES.eligible, 'ELIGIBLE', { positive, negative });
	}
	if (!jobCountry && !job.location.raw) {
		return located(null, 'UNKNOWN', {
			positive,
			negative,
			warnings: ['The listing does not say where the job is or which countries it accepts.']
		});
	}
	if (!candidateCountry) {
		return located(null, 'UNKNOWN', {
			positive,
			negative,
			warnings: [
				`The job is limited to ${where}; add your country to your profile to check eligibility.`
			]
		});
	}
	if (!jobCountry) {
		// A region ("Europe", "Asia Only") without a country list cannot be checked reliably.
		return located(null, 'UNKNOWN', {
			positive,
			negative,
			warnings: [`Availability is limited to ${where}. Check whether your country is included.`]
		});
	}

	const sameCountry = jobCountry === candidateCountry;
	if (sameCountry) {
		if (job.workMode === 'REMOTE') {
			positive.push(`The job is open to candidates in ${job.location.country}, where you are.`);
			return located(LOCATION_SCORES.eligible, 'ELIGIBLE', { positive, negative });
		}
		const sameCity =
			job.location.city &&
			profile.location.city?.trim().toLowerCase() === job.location.city.trim().toLowerCase();
		positive.push(sameCity ? `The job is in your city.` : `The job is in your country.`);
		return located(sameCity ? LOCATION_SCORES.sameCity : LOCATION_SCORES.sameCountry, 'ELIGIBLE', {
			positive,
			negative
		});
	}

	// The job is in another country than the candidate.
	const restrictedToCountry = /\bonly\b/i.test(job.location.raw ?? '');
	const needsAuthorization = AUTHORIZATION_REQUIRED.test(text);
	if (needsAuthorization && NO_SPONSORSHIP.test(text)) {
		return located(LOCATION_SCORES.notEligible, 'NOT_ELIGIBLE', {
			positive,
			negative: [
				...negative,
				`The job requires authorization to work in ${job.location.country} and does not offer visa sponsorship.`
			]
		});
	}
	if (job.workMode === 'REMOTE') {
		if (restrictedToCountry) {
			return located(LOCATION_SCORES.notEligible, 'NOT_ELIGIBLE', {
				positive,
				negative: [
					...negative,
					`Remote work is limited to ${job.location.raw}; you are in ${profile.location.country}.`
				]
			});
		}
		return located(null, 'UNKNOWN', {
			positive,
			negative,
			warnings: [
				`The remote job lists ${job.location.country}; it does not say whether other countries are accepted.`
			]
		});
	}

	// On-site or hybrid abroad: relocation, possibly with sponsorship.
	const eligibility: EligibilityStatus = SPONSORSHIP_AVAILABLE.test(text)
		? 'REQUIRES_SPONSORSHIP'
		: 'REQUIRES_RELOCATION';
	const warnings = needsAuthorization
		? [`The job requires authorization to work in ${job.location.country}.`]
		: [];
	const targets = unique([...profile.targetCountries, ...(preference?.targetCountries ?? [])]).map(
		countryKey
	);
	if (targets.includes(jobCountry)) {
		positive.push(
			`${job.location.country} is one of your target countries; the job requires relocation.`
		);
		return located(LOCATION_SCORES.relocationAccepted, eligibility, {
			positive,
			negative,
			warnings
		});
	}
	return located(LOCATION_SCORES.notEligible, eligibility, {
		positive,
		negative: [
			...negative,
			`The job requires relocation to ${job.location.country}, which is not one of your target countries.`
		],
		warnings
	});
}

// ---------------------------------------------------------------------------------------------
// Employment type (§7)

export function evaluateEmploymentType({
	job,
	profile,
	preference
}: MatchingInput): CategoryEvaluation {
	const preferred = unique([
		...profile.preferredEmploymentTypes,
		...(preference?.employmentTypes ?? [])
	]);
	// No stated preference means no penalty: the category is left out (§7.2).
	if (preferred.length === 0) return evaluation(null);
	if (job.employmentType === 'UNKNOWN') {
		return evaluation(null, { warnings: ['The listing does not state the employment type.'] });
	}
	const label = EMPLOYMENT_TYPE_LABELS[job.employmentType];
	if (preferred.includes(job.employmentType)) {
		return evaluation(EMPLOYMENT_SCORES.preferred, {
			positive: [`${label} matches your preferred employment type.`]
		});
	}
	if (preferred.some((type) => COMPATIBLE_EMPLOYMENT[type]?.includes(job.employmentType))) {
		return evaluation(EMPLOYMENT_SCORES.compatible, {
			positive: [`${label} is close to your preferred employment type.`]
		});
	}
	return evaluation(EMPLOYMENT_SCORES.notPreferred, {
		negative: [`${label} is not one of your preferred employment types.`]
	});
}

// ---------------------------------------------------------------------------------------------
// Salary (§8)

/** Months per period for the periods that convert exactly; hours and days depend on workload. */
const MONTHS_PER_PERIOD: Partial<Record<SalaryPeriod, number>> = { MONTH: 1, YEAR: 12 };

function toPeriod(amount: number, from: SalaryPeriod, to: SalaryPeriod): number | undefined {
	if (from === to && from !== 'UNKNOWN') return amount;
	const fromMonths = MONTHS_PER_PERIOD[from];
	const toMonths = MONTHS_PER_PERIOD[to];
	return fromMonths && toMonths ? (amount / fromMonths) * toMonths : undefined;
}

export function evaluateSalary({ job, profile, preference }: MatchingInput): CategoryEvaluation {
	const expectation = profile.salaryExpectation ?? preference?.salary;
	const expected = expectation && (expectation.min ?? expectation.max);
	// Without an expectation the category is left out (§8.2).
	if (!expectation || expected === undefined) return evaluation(null);

	const salary = job.salary;
	const offeredHigh = salary && (salary.max ?? salary.min);
	if (!salary || offeredHigh === undefined) {
		return evaluation(null, { warnings: ['Salary information is unavailable.'] });
	}
	if ((salary.currency ?? '') !== (expectation.currency ?? '')) {
		return evaluation(null, {
			warnings: [
				`The salary is in ${salary.currency ?? 'an unstated currency'} and your expectation in ${expectation.currency ?? 'an unstated currency'}; they were not compared.`
			]
		});
	}
	const high = toPeriod(offeredHigh, salary.period, expectation.period);
	const low = toPeriod(salary.min ?? offeredHigh, salary.period, expectation.period);
	if (high === undefined || low === undefined) {
		return evaluation(null, {
			warnings: ['The salary period cannot be compared with your expectation.']
		});
	}
	if (low >= expected) {
		return evaluation(SALARY_SCORES.meets, { positive: ['The salary meets your expectation.'] });
	}
	if (high >= expected) {
		return evaluation(SALARY_SCORES.overlaps, {
			positive: ['The salary range partially meets your expectation.']
		});
	}
	return evaluation(SALARY_SCORES.below, {
		negative: ['The salary is below your expectation.']
	});
}

// ---------------------------------------------------------------------------------------------
// Hard filters (§9)

/**
 * Explicit reasons to keep a job out of best matches. Only the user's explicit preferences and
 * explicit job restrictions count; unknown information never excludes a job (§9.2).
 */
export function getExclusionReasons(
	input: MatchingInput,
	eligibility: EligibilityStatus
): string[] {
	const { job, preference } = input;
	const reasons: string[] = [];
	const jobCountry = countryKey(job.location.country);
	const excluded = (preference?.excludedCountries ?? []).map(countryKey);
	if (jobCountry && excluded.includes(jobCountry)) {
		reasons.push(`${job.location.country} is one of your excluded countries.`);
	}
	const haystack = [job.title, job.company, jobText(job)].join('\n').toLowerCase();
	for (const keyword of preference?.excludedKeywords ?? []) {
		const term = keyword.trim().toLowerCase();
		if (term && haystack.includes(term))
			reasons.push(`Contains the excluded keyword "${keyword.trim()}".`);
	}
	if (eligibility === 'NOT_ELIGIBLE') {
		reasons.push('The job explicitly does not accept candidates from your location.');
	}
	const roles = targetRoles(input);
	if (roles.length > 0 && !matchJobTitle(job.title, roles, technicalSkills(input.profile))) {
		reasons.push(
			`The job title matches none of your target roles (${roles.join(', ')}) or your skills.`
		);
	}
	return reasons;
}

/** The candidate's skills without soft skills, as labels that can appear in a job title. */
function technicalSkills(profile: CandidateProfile): string[] {
	return [...candidateSkillKeys(profile)].filter((key) => !isSoftSkill(key)).map(getSkillLabel);
}

/** Target roles from Job Preferences, otherwise from the CV headline. */
function targetRoles({ profile, preference }: MatchingInput): string[] {
	return resolveTargetRoles(preference?.targetRoles, profile.headline);
}

/** Positive reason when the title matches a target role (MATCHING_RULES.md §20.2). */
export function getRoleReason(input: MatchingInput): string[] {
	const roles = targetRoles(input);
	if (roles.length === 0) return [];
	const match = matchJobTitle(input.job.title, roles, technicalSkills(input.profile));
	if (!match) return [];
	return [
		match.kind === 'role'
			? `The job title matches your target role "${match.label}".`
			: `The job title names ${match.label}, a skill on your CV.`
	];
}
