/** Words that name the same kind of role in a job title (MATCHING_RULES.md §20.2). */
const ROLE_FAMILY = new Set([
	'developer',
	'developers',
	'engineer',
	'engineers',
	'programmer',
	'programmers',
	'dev',
	'swe'
]);

/** Seniority and filler words: "Senior Frontend Developer" is still a frontend developer role. */
const IGNORED = new Set([
	'senior',
	'sr',
	'junior',
	'jr',
	'mid',
	'level',
	'lead',
	'principal',
	'staff',
	'entry',
	'intern',
	'i',
	'ii',
	'iii',
	'iv',
	'and',
	'or',
	'of',
	'the',
	'a',
	'an'
]);

/** Comparison words of a title or role: spellings unified, family words merged, filler dropped. */
function roleWords(text: string): string[] {
	return text
		.toLowerCase()
		.replace(/\bfront[\s-]+end\b/g, 'frontend')
		.replace(/\bback[\s-]+end\b/g, 'backend')
		.replace(/\bfull[\s-]+stack\b/g, 'fullstack')
		.split(/[^\p{L}\p{N}+#]+/u)
		.filter((word) => word && !IGNORED.has(word))
		.map((word) => (ROLE_FAMILY.has(word) ? 'developer' : word));
}

/** Why a job title fits the user: one of their target roles, or a skill from their CV. */
export interface TitleMatch {
	kind: 'role' | 'skill';
	label: string;
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * How a job title fits the user (MATCHING_RULES.md §20.2):
 * - a target role whose words all appear in the title, in any order ("Backend Developer" fits
 *   "Senior Software Engineer, Back-End"), or
 * - a developer or engineer title that names one of the candidate's technical skills ("Svelte
 *   Developer" for a candidate with Svelte). Callers pass skills without soft skills.
 * `undefined` when neither applies.
 */
export function matchJobTitle(
	title: string,
	targetRoles: string[],
	skills: string[] = []
): TitleMatch | undefined {
	const words = roleWords(title);
	const wordSet = new Set(words);
	const role = targetRoles.find((target) => {
		const required = roleWords(target);
		return required.length > 0 && required.every((word) => wordSet.has(word));
	});
	if (role) return { kind: 'role', label: role };
	if (!wordSet.has('developer')) return undefined;
	const skill = skills.find(
		(name) =>
			name.trim() &&
			new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(name.trim())}(?![\\p{L}\\p{N}+#])`, 'iu').test(
				title
			)
	);
	return skill ? { kind: 'skill', label: skill.trim() } : undefined;
}

/**
 * The roles a user is looking for: the target roles from Job Preferences, otherwise the parts of
 * the CV headline ("Frontend Developer | Fullstack" → two roles). Blanks are removed
 * (MATCHING_RULES.md §20.2).
 */
export function resolveTargetRoles(
	preferenceRoles: string[] | undefined,
	headline: string | undefined
): string[] {
	const clean = (roles: string[]) => roles.map((role) => role.trim()).filter(Boolean);
	const preferred = clean(preferenceRoles ?? []);
	if (preferred.length > 0) return preferred;
	return clean((headline ?? '').split(/[|,/;()·•–—]|\s-\s/));
}
