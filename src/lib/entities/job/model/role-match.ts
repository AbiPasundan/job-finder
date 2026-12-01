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

/**
 * The first target role whose words all appear in the job title, in any order: "Backend
 * Developer" matches "Senior Software Engineer, Back-End". `undefined` when none does.
 */
export function findMatchingRole(title: string, targetRoles: string[]): string | undefined {
	const words = new Set(roleWords(title));
	return targetRoles.find((role) => {
		const required = roleWords(role);
		return required.length > 0 && required.every((word) => words.has(word));
	});
}
