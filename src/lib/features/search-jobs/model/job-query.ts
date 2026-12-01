import {
	matchJobTitle,
	getPublishedAt,
	isJobExpired,
	jobRepository,
	type Job
} from '#entities/job';
import {
	EMPLOYMENT_TYPES,
	JOB_STATUSES,
	WORK_MODES,
	type EmploymentType,
	type JobStatus,
	type WorkMode
} from '#shared/types';

export const JOB_SORTS = ['newest', 'oldest', 'collected', 'match', 'salary'] as const;
export type JobSort = (typeof JOB_SORTS)[number];

export const POSTED_WITHIN = ['any', '1', '7', '30'] as const;
export type PostedWithin = (typeof POSTED_WITHIN)[number];

/** Everything that narrows and orders the job list. Kept in the URL so it survives reloads. */
export interface JobQuery {
	q: string;
	sources: string[];
	location: string;
	country: string;
	workModes: WorkMode[];
	employmentTypes: EmploymentType[];
	statuses: JobStatus[];
	/** Minimum yearly salary in US dollars; 0 means no salary filter. */
	minSalary: number;
	postedWithin: PostedWithin;
	/** Off by default: expired jobs the user has not acted on are hidden (TASKS.md D24). */
	showExpired: boolean;
	/**
	 * On by default: only jobs whose title matches a target role and that no preference excludes
	 * (MATCHING_RULES.md §20.2, TASKS.md D36). Off shows every job.
	 */
	matchRoles: boolean;
	sort: JobSort;
}

export const DEFAULT_JOB_QUERY: JobQuery = {
	q: '',
	sources: [],
	location: '',
	country: '',
	workModes: [],
	employmentTypes: [],
	statuses: [],
	minSalary: 0,
	postedWithin: 'any',
	showExpired: false,
	matchRoles: true,
	sort: 'newest'
};

const LIST_KEYS = ['sources', 'workModes', 'employmentTypes', 'statuses'] as const;

function pickAllowed<T extends string>(values: string[], allowed: readonly T[]): T[] {
	return values.filter((value): value is T => (allowed as readonly string[]).includes(value));
}

/** Reads a query from URL parameters; unknown or invalid values fall back to the defaults. */
export function parseJobQuery(params: Pick<URLSearchParams, 'get' | 'getAll'>): JobQuery {
	const list = (key: string) => params.getAll(key).filter(Boolean);
	const salary = Number(params.get('minSalary'));
	const sort = params.get('sort') ?? '';
	const postedWithin = params.get('posted') ?? '';
	return {
		q: params.get('q')?.trim() ?? '',
		sources: list('sources'),
		location: params.get('location')?.trim() ?? '',
		country: params.get('country')?.trim() ?? '',
		workModes: pickAllowed(list('workModes'), WORK_MODES),
		employmentTypes: pickAllowed(list('employmentTypes'), EMPLOYMENT_TYPES),
		statuses: pickAllowed(list('statuses'), JOB_STATUSES),
		minSalary: Number.isFinite(salary) && salary > 0 ? Math.floor(salary) : 0,
		postedWithin: (POSTED_WITHIN as readonly string[]).includes(postedWithin)
			? (postedWithin as PostedWithin)
			: 'any',
		showExpired: params.get('expired') === '1',
		matchRoles: params.get('roles') !== '0',
		sort: (JOB_SORTS as readonly string[]).includes(sort) ? (sort as JobSort) : 'newest'
	};
}

/** URL parameters for a query; default values are left out to keep URLs short. */
export function serializeJobQuery(query: JobQuery): URLSearchParams {
	const params = new URLSearchParams();
	if (query.q.trim()) params.set('q', query.q.trim());
	for (const key of LIST_KEYS) for (const value of query[key]) params.append(key, value);
	if (query.location.trim()) params.set('location', query.location.trim());
	if (query.country) params.set('country', query.country);
	if (query.minSalary > 0) params.set('minSalary', String(query.minSalary));
	if (query.postedWithin !== 'any') params.set('posted', query.postedWithin);
	if (query.showExpired) params.set('expired', '1');
	if (!query.matchRoles) params.set('roles', '0');
	if (query.sort !== 'newest') params.set('sort', query.sort);
	return params;
}

/** True when any filter or search narrows the list (sorting does not count). */
export function isFiltered(query: JobQuery): boolean {
	return serializeJobQuery({ ...query, sort: 'newest' }).size > 0;
}

const YEARLY_FACTOR = { HOUR: 2080, DAY: 260, MONTH: 12, YEAR: 1, UNKNOWN: undefined };

/**
 * Highest yearly USD amount a job offers, for filtering and sorting. Other currencies and
 * unknown periods are not comparable and yield `undefined`.
 * shortcut: no currency conversion; upgrade when non-USD salaries become common.
 */
export function yearlyUsdSalary(salary: Job['salary']): number | undefined {
	if (!salary || (salary.currency && salary.currency !== 'USD')) return undefined;
	const factor = YEARLY_FACTOR[salary.period];
	const amount = salary.max ?? salary.min;
	return factor === undefined || amount === undefined ? undefined : amount * factor;
}

const contains = (text: string | undefined, term: string) =>
	(text ?? '').toLowerCase().includes(term);

/** What the "fits me" filter compares against; both empty means it keeps every job. */
export interface FitContext {
	/** Target roles (Job Preferences, otherwise the CV headline). */
	targetRoles?: string[];
	/** The candidate's technical skills; a developer title naming one fits too. */
	skills?: string[];
	/** Jobs whose match result has exclusion reasons (excluded country or keyword, not eligible). */
	excludedJobIds?: ReadonlySet<string>;
}

/** Whether a job fits the user's target roles and preferences. Jobs the user acted on always do. */
export function fitsUser(
	job: Job,
	{ targetRoles = [], skills = [], excludedJobIds }: FitContext
): boolean {
	if (job.status !== 'NEW') return true;
	if (targetRoles.length > 0 && !matchJobTitle(job.title, targetRoles, skills)) return false;
	return !excludedJobIds?.has(job.id);
}

/** Whether one job passes every part of the query. */
export function matchesJobQuery(
	job: Job,
	query: JobQuery,
	now = Date.now(),
	fit: FitContext = {}
): boolean {
	if (query.matchRoles && !fitsUser(job, fit)) return false;
	// Saved, applied and other jobs the user acted on always stay visible once expired.
	if (!query.showExpired && job.status === 'NEW' && isJobExpired(job, now)) return false;
	const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
	if (terms.length > 0) {
		const haystack = [
			job.title,
			job.company,
			job.descriptionText ?? job.description,
			job.requirements.skills.join(' ')
		]
			.join('\n')
			.toLowerCase();
		// Every word must appear somewhere, so "svelte remote" narrows instead of widening.
		if (!terms.every((term) => haystack.includes(term))) return false;
	}
	if (query.sources.length > 0 && !job.sourceIds.some((id) => query.sources.includes(id))) {
		return false;
	}
	if (query.location) {
		const term = query.location.toLowerCase();
		const { raw, city, region, country, isWorldwide } = job.location;
		// A job open worldwide is open in every location the user asks for.
		if (!isWorldwide && ![raw, city, region, country].some((part) => contains(part, term))) {
			return false;
		}
	}
	if (query.country && job.location.country !== query.country) return false;
	if (query.workModes.length > 0 && !query.workModes.includes(job.workMode)) return false;
	if (query.employmentTypes.length > 0 && !query.employmentTypes.includes(job.employmentType)) {
		return false;
	}
	if (query.statuses.length > 0 && !query.statuses.includes(job.status)) return false;
	if (query.minSalary > 0 && (yearlyUsdSalary(job.salary) ?? -1) < query.minSalary) return false;
	if (query.postedWithin !== 'any') {
		const age = now - Date.parse(getPublishedAt(job));
		if (age > Number(query.postedWithin) * 86_400_000) return false;
	}
	return true;
}

interface Hit {
	id: string;
	published: number;
	collected: number;
	salary?: number;
	score?: number;
}

/** Orders hits; missing salaries and scores go last, ties fall back to newest first. */
function compareHits(sort: JobSort): (a: Hit, b: Hit) => number {
	const newest = (a: Hit, b: Hit) => b.published - a.published || a.id.localeCompare(b.id);
	const lastIfMissing = (pick: (hit: Hit) => number | undefined) => (a: Hit, b: Hit) =>
		(pick(b) ?? -1) - (pick(a) ?? -1) || newest(a, b);
	switch (sort) {
		case 'oldest':
			return (a, b) => a.published - b.published || a.id.localeCompare(b.id);
		case 'collected':
			return (a, b) => b.collected - a.collected || newest(a, b);
		case 'salary':
			return lastIfMissing((hit) => hit.salary);
		case 'match':
			return lastIfMissing((hit) => hit.score);
		default:
			return newest;
	}
}

export interface JobSearchResult {
	/** Ids of every matching job in display order; load them page by page with `getMany`. */
	ids: string[];
	/** Countries present in the whole job collection, for the country filter. */
	countries: string[];
}

/**
 * Searches the local job collection. Jobs are streamed one at a time and only the ids and
 * sort keys of matches are kept, so large collections are not held in memory.
 */
export async function searchJobs(
	query: JobQuery,
	scores: ReadonlyMap<string, number> = new Map(),
	fit: FitContext = {}
): Promise<JobSearchResult> {
	const hits: Hit[] = [];
	const countries = new Set<string>();
	const now = Date.now();
	await jobRepository.each((job) => {
		if (job.location.country) countries.add(job.location.country);
		if (!matchesJobQuery(job, query, now, fit)) return;
		hits.push({
			id: job.id,
			published: Date.parse(getPublishedAt(job)),
			collected: Date.parse(job.firstCollectedAt),
			salary: yearlyUsdSalary(job.salary),
			score: scores.get(job.id)
		});
	});
	hits.sort(compareHits(query.sort));
	return { ids: hits.map((hit) => hit.id), countries: [...countries].sort() };
}
