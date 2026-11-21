import type {
	CandidateLanguage,
	Education,
	ExtractedProfile,
	Project,
	WorkExperience
} from '#entities/candidate-profile';
import { findSkillsInText, getSkillLabel, normalizeSkill } from '#entities/skill';
import { createId } from '#shared/lib/id';

/*
 * Rule-based CV parsing (TECH_STACK.md §10). It recognises common English and Indonesian CV
 * layouts and returns only what it can read directly from the text: when a value is not
 * clearly present it stays empty. Everything returned is a suggestion for the user to review.
 */

type Section =
	| 'summary'
	| 'experience'
	| 'education'
	| 'skills'
	| 'languages'
	| 'projects'
	| 'certifications'
	| 'other';

const SECTION_HEADINGS: Record<Section, string[]> = {
	summary: [
		'summary',
		'professional summary',
		'profile',
		'about me',
		'about',
		'objective',
		'career objective',
		'ringkasan',
		'tentang saya',
		'profil'
	],
	experience: [
		'experience',
		'work experience',
		'professional experience',
		'employment history',
		'work history',
		'employment',
		'pengalaman',
		'pengalaman kerja'
	],
	education: ['education', 'academic background', 'pendidikan', 'riwayat pendidikan'],
	skills: [
		'skills',
		'technical skills',
		'core competencies',
		'competencies',
		'tech stack',
		'keahlian',
		'kemampuan',
		'keterampilan'
	],
	languages: ['languages', 'language', 'bahasa'],
	projects: ['projects', 'personal projects', 'portfolio', 'proyek', 'projek'],
	certifications: [
		'certifications',
		'certificates',
		'licenses & certifications',
		'sertifikasi',
		'sertifikat'
	],
	other: [
		'interests',
		'hobbies',
		'references',
		'awards',
		'achievements',
		'volunteering',
		'organizations',
		'organisasi',
		'publications'
	]
};

const HEADING_TO_SECTION = new Map<string, Section>(
	(Object.entries(SECTION_HEADINGS) as [Section, string[]][]).flatMap(([section, headings]) =>
		headings.map((heading) => [heading, section] as const)
	)
);

function sectionOf(line: string): Section | undefined {
	const heading = line
		.toLowerCase()
		.replace(/[:\s]+$/, '')
		.trim();
	return heading.length <= 40 ? HEADING_TO_SECTION.get(heading) : undefined;
}

const MONTHS: Record<string, string> = {
	jan: '01',
	januari: '01',
	feb: '02',
	februari: '02',
	mar: '03',
	maret: '03',
	apr: '04',
	april: '04',
	may: '05',
	mei: '05',
	jun: '06',
	juni: '06',
	jul: '07',
	juli: '07',
	aug: '08',
	agu: '08',
	agustus: '08',
	sep: '09',
	sept: '09',
	september: '09',
	oct: '10',
	okt: '10',
	oktober: '10',
	nov: '11',
	november: '11',
	dec: '12',
	des: '12',
	desember: '12'
};

const MONTH = '(?:jan|feb|mar|apr|may|mei|jun|jul|aug|agu|sep|sept|oct|okt|nov|dec|des)[a-z]*\\.?';
const POINT = `(?:${MONTH}\\s+\\d{4}|(?:0?[1-9]|1[0-2])[/.]\\d{4}|\\d{4})`;
const CURRENT = '(?:present|current|now|today|sekarang|saat ini)';
const RANGE = new RegExp(
	`(${POINT})\\s*(?:-|–|—|to|until|sampai|s/d)\\s*(${POINT}|${CURRENT})`,
	'i'
);

function toPartialDate(point: string): string | undefined {
	const numeric = point.match(/^(\d{1,2})[/.](\d{4})$/);
	if (numeric) return `${numeric[2]}-${numeric[1].padStart(2, '0')}`;
	const named = point.match(/^([a-z]+)\.?\s+(\d{4})$/i);
	if (named) {
		const month = MONTHS[named[1].toLowerCase()] ?? MONTHS[named[1].toLowerCase().slice(0, 3)];
		return month ? `${named[2]}-${month}` : named[2];
	}
	return /^\d{4}$/.test(point) ? point : undefined;
}

interface Period {
	startDate?: string;
	endDate?: string;
	isCurrent: boolean;
	/** The line with the date range removed. */
	rest: string;
}

function findPeriod(line: string): Period | undefined {
	const match = line.match(RANGE);
	if (!match) return undefined;
	const isCurrent = new RegExp(`^${CURRENT}$`, 'i').test(match[2]);
	return {
		startDate: toPartialDate(match[1]),
		endDate: isCurrent ? undefined : toPartialDate(match[2]),
		isCurrent,
		rest: line
			.replace(match[0], '')
			.replace(/[\s|,()–—-]+$/, '')
			.replace(/^[\s|,()–—-]+/, '')
			.trim()
	};
}

const SEPARATOR = /\s+(?:at|@|di|-|–|—|\|)\s+|\s*[|,]\s*/i;

interface Entry {
	header: string;
	/** The line above the header, which may belong to this entry (e.g. an institution). */
	before?: string;
	period: Period;
	details: string[];
}

/** Splits a section into entries, each anchored on a line that holds a date range. */
function splitEntries(lines: string[]): Entry[] {
	const anchors: { headerIndex: number; dateIndex: number; period: Period }[] = [];
	lines.forEach((line, index) => {
		const period = findPeriod(line);
		if (!period) return;
		// A date on its own line belongs to the title line above it.
		const headerIndex = period.rest.length < 3 && index > 0 ? index - 1 : index;
		anchors.push({ headerIndex, dateIndex: index, period });
	});

	return anchors.map((anchor, position) => {
		const end = anchors[position + 1]?.headerIndex ?? lines.length;
		const header =
			anchor.headerIndex === anchor.dateIndex
				? anchor.period.rest
				: [lines[anchor.headerIndex], anchor.period.rest].filter(Boolean).join(' | ');
		return {
			header,
			before: lines[anchor.headerIndex - 1],
			period: anchor.period,
			details: lines.slice(anchor.dateIndex + 1, end)
		};
	});
}

const clean = (value: string) => value.replace(/^[•\-*▪◦·]\s*/, '').trim();

function parseExperiences(lines: string[]): WorkExperience[] {
	return splitEntries(lines).map(({ header, period, details }) => {
		const [position = '', company = ''] = header.split(SEPARATOR).map((part) => part.trim());
		const description = details.map(clean).filter(Boolean).join('\n');
		return {
			id: createId(),
			position,
			company,
			description: description || undefined,
			startDate: period.startDate,
			endDate: period.endDate,
			isCurrent: period.isCurrent
		};
	});
}

const DEGREE =
	/\b(bachelor|master|doctor|ph\.?d|b\.?sc|m\.?sc|b\.?a|m\.?a|b\.?eng|m\.?eng|mba|diploma|associate|s\.?kom|s\.?t|s1|s2|s3|d3|d4|sarjana|magister)\b/i;
const INSTITUTION =
	/\b(university|universitas|institute|institut|college|school|sekolah|politeknik|polytechnic|academy|akademi|sma|smk)\b/i;

function parseEducation(lines: string[]): Education[] {
	return splitEntries(lines).map(({ header, before, details, period }) => {
		const parts = [...header.split(SEPARATOR), before ?? '', ...details.slice(0, 2)]
			.map(clean)
			.filter(Boolean);
		const institution = parts.find((part) => INSTITUTION.test(part)) ?? '';
		const degree = parts.find((part) => part !== institution && DEGREE.test(part));
		return {
			id: createId(),
			institution,
			degree,
			startDate: period.startDate,
			endDate: period.endDate,
			isCurrent: period.isCurrent
		};
	});
}

const LIST_SPLIT = /\s*[,;•|·▪]\s*|\n/;

function parseListItems(lines: string[]): string[] {
	return lines
		.map((line) => line.replace(/^[^:]{1,30}:\s*/, '')) // "Frontend: React, Vue"
		.flatMap((line) => line.split(LIST_SPLIT))
		.map(clean)
		.filter((item) => item.length > 0 && item.length <= 40);
}

const LANGUAGE_LEVELS: [RegExp, CandidateLanguage['proficiency']][] = [
	[/native|mother tongue|bahasa ibu/i, 'NATIVE'],
	[/fluent|full professional|fasih/i, 'FLUENT'],
	[/advanced|professional working/i, 'ADVANCED'],
	[/intermediate|limited working|menengah/i, 'INTERMEDIATE'],
	[/basic|elementary|beginner|dasar/i, 'BASIC']
];

function parseLanguages(lines: string[]): CandidateLanguage[] {
	return lines
		.flatMap((line) => line.split(/\s*[,;•|]\s*/))
		.map(clean)
		.filter(Boolean)
		.map((item) => {
			const name = item.split(/\s*[(:\-–]\s*/)[0].trim();
			const proficiency = LANGUAGE_LEVELS.find(([pattern]) => pattern.test(item))?.[1];
			return { name, proficiency };
		})
		.filter((language) => /^[\p{L} ]{2,30}$/u.test(language.name));
}

function parseProjects(lines: string[]): Project[] {
	const projects: Project[] = [];
	for (const line of lines) {
		const text = clean(line);
		if (!text) continue;
		const isNew = /^[•\-*▪◦·]/.test(line) === false && text.length <= 80 && !/[.!]$/.test(text);
		if (isNew || projects.length === 0) {
			projects.push({ id: createId(), name: text, skills: [] });
		} else {
			const last = projects[projects.length - 1];
			last.description = last.description ? `${last.description}\n${text}` : text;
		}
	}
	return projects.map((project) => ({
		...project,
		skills: findSkillsInText(`${project.name} ${project.description ?? ''}`)
	}));
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+|\b)\d[\d\s().-]{7,}\d\b/g;
const LINK_PATTERN =
	/\b(?:https?:\/\/|www\.)[^\s,;)]+|\b(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com)\/[^\s,;)]+/gi;

function findPhone(text: string): string | undefined {
	for (const match of text.matchAll(PHONE)) {
		const digits = match[0].replace(/\D/g, '');
		// Date ranges such as "2019 - 2021" also look like numbers; real phones have 9–15 digits.
		const range = match[0].match(RANGE)?.[0];
		const isDateRange = range !== undefined && range.length === match[0].trim().length;
		if (digits.length >= 9 && digits.length <= 15 && !isDateRange) return match[0].trim();
	}
	return undefined;
}

function isWebUrl(value: string): boolean {
	try {
		return new URL(value).hostname.includes('.');
	} catch {
		return false;
	}
}

function findLinks(text: string): string[] {
	const links = [...text.matchAll(LINK_PATTERN)].map((match) => {
		const url = match[0].replace(/\.+$/, '');
		return /^https?:\/\//i.test(url) ? url : `https://${url}`;
	});
	return [...new Set(links)].filter(isWebUrl);
}

const NAME = /^[\p{Lu}][\p{L}'.-]*(?:\s+[\p{L}][\p{L}'.-]*){1,4}$/u;

/** Turns extracted CV text into profile suggestions. */
export function parseCvText(text: string): ExtractedProfile {
	const lines = text
		.split(/\r?\n/)
		.map((line) => line.replace(/\s+/g, ' ').trim())
		.filter(Boolean);

	const sections: Record<Section, string[]> = {
		summary: [],
		experience: [],
		education: [],
		skills: [],
		languages: [],
		projects: [],
		certifications: [],
		other: []
	};
	const header: string[] = [];
	let current: Section | undefined;
	for (const line of lines) {
		const section = sectionOf(line);
		if (section) current = section;
		else if (current) sections[current].push(line);
		else header.push(line);
	}

	const contact = (line: string) =>
		EMAIL.test(line) || findPhone(line) !== undefined || findLinks(line).length > 0;
	const nameIndex = header.slice(0, 5).findIndex((line) => NAME.test(line) && !contact(line));
	const fullName = nameIndex >= 0 ? header[nameIndex] : undefined;
	const headlineLine = nameIndex >= 0 ? header[nameIndex + 1] : undefined;
	const headline =
		headlineLine && headlineLine.length <= 80 && !contact(headlineLine) ? headlineLine : undefined;

	const skillNames = [...parseListItems(sections.skills), ...findSkillsInText(text)];
	const skills = new Map<string, { name: string; normalizedName: string }>();
	for (const name of skillNames) {
		const normalizedName = normalizeSkill(name);
		if (!skills.has(normalizedName))
			skills.set(normalizedName, { name: getSkillLabel(name), normalizedName });
	}

	return {
		fullName,
		email: text.match(EMAIL)?.[0],
		phone: findPhone(header.join('\n')) ?? findPhone(text),
		headline,
		summary: sections.summary.join(' ') || undefined,
		skills: [...skills.values()],
		workExperiences: parseExperiences(sections.experience),
		education: parseEducation(sections.education),
		languages: parseLanguages(sections.languages),
		links: findLinks(text),
		certifications: sections.certifications.map(clean).filter(Boolean),
		projects: parseProjects(sections.projects)
	};
}
