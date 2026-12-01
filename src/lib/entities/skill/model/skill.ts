/**
 * Skill vocabulary shared by CV parsing and matching. Keys are normalized names, values the
 * display name and the spellings that mean the same skill. Matching against this list is how
 * skills are recognised in free text, so a skill missing here is simply not detected.
 */
const SKILLS: Record<string, { label: string; aliases?: string[]; soft?: boolean }> = {
	javascript: { label: 'JavaScript', aliases: ['js', 'ecmascript', 'es6'] },
	typescript: { label: 'TypeScript', aliases: ['ts'] },
	python: { label: 'Python' },
	java: { label: 'Java' },
	kotlin: { label: 'Kotlin' },
	swift: { label: 'Swift' },
	go: { label: 'Go', aliases: ['golang'] },
	rust: { label: 'Rust' },
	php: { label: 'PHP' },
	ruby: { label: 'Ruby' },
	csharp: { label: 'C#', aliases: ['c#', 'c sharp'] },
	cpp: { label: 'C++', aliases: ['c++'] },
	dart: { label: 'Dart' },
	html: { label: 'HTML', aliases: ['html5'] },
	css: { label: 'CSS', aliases: ['css3'] },
	sass: { label: 'Sass', aliases: ['scss'] },
	tailwindcss: { label: 'Tailwind CSS', aliases: ['tailwind', 'tailwind css'] },
	bootstrap: { label: 'Bootstrap' },
	react: { label: 'React', aliases: ['react.js', 'reactjs'] },
	nextjs: { label: 'Next.js', aliases: ['next.js', 'next js'] },
	vue: { label: 'Vue', aliases: ['vue.js', 'vuejs'] },
	nuxt: { label: 'Nuxt', aliases: ['nuxt.js', 'nuxtjs'] },
	angular: { label: 'Angular', aliases: ['angularjs'] },
	svelte: { label: 'Svelte' },
	sveltekit: { label: 'SvelteKit', aliases: ['svelte kit'] },
	redux: { label: 'Redux' },
	nodejs: { label: 'Node.js', aliases: ['node', 'node.js', 'node js'] },
	express: { label: 'Express', aliases: ['express.js', 'expressjs'] },
	nestjs: { label: 'NestJS', aliases: ['nest.js'] },
	django: { label: 'Django' },
	flask: { label: 'Flask' },
	fastapi: { label: 'FastAPI' },
	laravel: { label: 'Laravel' },
	spring: { label: 'Spring', aliases: ['spring boot', 'springboot'] },
	rails: { label: 'Ruby on Rails', aliases: ['ruby on rails', 'ror'] },
	flutter: { label: 'Flutter' },
	reactnative: { label: 'React Native', aliases: ['react native'] },
	graphql: { label: 'GraphQL' },
	restapi: { label: 'REST APIs', aliases: ['rest api', 'restful', 'rest apis', 'restful api'] },
	sql: { label: 'SQL' },
	postgresql: { label: 'PostgreSQL', aliases: ['postgres'] },
	mysql: { label: 'MySQL' },
	mongodb: { label: 'MongoDB', aliases: ['mongo'] },
	redis: { label: 'Redis' },
	firebase: { label: 'Firebase' },
	supabase: { label: 'Supabase' },
	docker: { label: 'Docker' },
	kubernetes: { label: 'Kubernetes', aliases: ['k8s'] },
	aws: { label: 'AWS', aliases: ['amazon web services'] },
	gcp: { label: 'Google Cloud', aliases: ['google cloud', 'google cloud platform'] },
	azure: { label: 'Azure', aliases: ['microsoft azure'] },
	git: { label: 'Git' },
	github: { label: 'GitHub' },
	cicd: { label: 'CI/CD', aliases: ['ci/cd', 'ci cd'] },
	linux: { label: 'Linux' },
	figma: { label: 'Figma' },
	jest: { label: 'Jest' },
	vitest: { label: 'Vitest' },
	playwright: { label: 'Playwright' },
	cypress: { label: 'Cypress' },
	webpack: { label: 'Webpack' },
	vite: { label: 'Vite' },
	machinelearning: { label: 'Machine Learning', aliases: ['machine learning', 'ml'] },
	pandas: { label: 'Pandas' },
	tensorflow: { label: 'TensorFlow' },
	pytorch: { label: 'PyTorch' },
	excel: { label: 'Excel', aliases: ['microsoft excel'] },
	seo: { label: 'SEO' },
	agile: { label: 'Agile' },
	scrum: { label: 'Scrum' },
	communication: { label: 'Communication', soft: true },
	leadership: { label: 'Leadership', soft: true },
	teamwork: { label: 'Teamwork', soft: true },
	problemsolving: {
		label: 'Problem Solving',
		aliases: ['problem solving', 'problem-solving'],
		soft: true
	}
};

const lower = (value: string) => value.toLowerCase().trim().replace(/\s+/g, ' ');

const ALIAS_TO_KEY = new Map<string, string>();
for (const [key, skill] of Object.entries(SKILLS)) {
	for (const spelling of [key, skill.label, ...(skill.aliases ?? [])]) {
		ALIAS_TO_KEY.set(lower(spelling), key);
	}
}

/**
 * Canonical comparison form of a skill name: known spellings map to one key ("React.js" and
 * "reactjs" become "react"); unknown skills are lower-cased with whitespace collapsed.
 */
export function normalizeSkill(name: string): string {
	const value = lower(name);
	return ALIAS_TO_KEY.get(value) ?? value;
}

/**
 * Soft skills appear in listings of every profession, so sharing one says nothing about whether
 * a job fits (MATCHING_RULES.md §20.2).
 */
export function isSoftSkill(name: string): boolean {
	return SKILLS[normalizeSkill(name)]?.soft === true;
}

/** Display name of a skill: the vocabulary label when known, the trimmed input otherwise. */
export function getSkillLabel(name: string): string {
	const key = ALIAS_TO_KEY.get(lower(name));
	return key ? SKILLS[key].label : name.trim();
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Longest spellings first so "react native" wins over "react". Boundaries exclude letters,
// digits and the symbols that are part of skill names (+, #, .).
const SPELLINGS = [...ALIAS_TO_KEY.keys()].sort((a, b) => b.length - a.length);
const SKILL_PATTERN = new RegExp(
	`(?<![\\p{L}\\p{N}+#.])(${SPELLINGS.map(escape).join('|')})(?![\\p{L}\\p{N}+#]|\\.[\\p{L}\\p{N}])`,
	'giu'
);

/** Skills that are also common words; in free text they count only when written as the label. */
const AMBIGUOUS = new Set([
	'go',
	'express',
	'spring',
	'swift',
	'rust',
	'dart',
	'ruby',
	'machinelearning'
]);

/** Known skills mentioned in free text, as display labels in order of first appearance. */
export function findSkillsInText(text: string): string[] {
	const found = new Map<string, string>();
	for (const match of text.matchAll(SKILL_PATTERN)) {
		const key = ALIAS_TO_KEY.get(lower(match[1]));
		if (!key || found.has(key)) continue;
		if (AMBIGUOUS.has(key) && match[1] !== SKILLS[key].label && lower(match[1]) === key) continue;
		found.set(key, SKILLS[key].label);
	}
	return [...found.values()];
}
