import { describe, expect, it } from 'vitest';
import { matchJobTitle, resolveTargetRoles } from './role-match';

const findMatchingRole = (title: string, roles: string[]) => matchJobTitle(title, roles)?.label;

const ROLES = [
	'Software Developer',
	'Frontend Developer',
	'Fullstack Developer',
	'Backend Developer'
];

describe('findMatchingRole', () => {
	it.each([
		['Senior Software Engineer', 'Software Developer'],
		['Front-End Engineer (Svelte)', 'Frontend Developer'],
		['Full Stack Developer II', 'Fullstack Developer'],
		['Software Engineer, Back End', 'Software Developer'],
		['Staff Engineer - Backend', 'Backend Developer']
	])('should match "%s" to %s', (title, role) => {
		expect(findMatchingRole(title, ROLES)).toBe(role);
	});

	it.each([
		'Account Executive - Commercial',
		'Accounting Analyst, Content Accounting',
		'Software Engineering Manager',
		'Data Engineer',
		'Content Marketing Manager Indonesia'
	])('should not match "%s"', (title) => {
		expect(findMatchingRole(title, ROLES)).toBeUndefined();
	});

	it('should match nothing without target roles or with blank ones', () => {
		expect(findMatchingRole('Software Engineer', [])).toBeUndefined();
		expect(findMatchingRole('Software Engineer', ['  ', 'Senior'])).toBeUndefined();
	});

	it('should let a single family word match every developer title', () => {
		expect(findMatchingRole('iOS Engineer', ['Developer'])).toBe('Developer');
	});
});

describe('matchJobTitle with CV skills', () => {
	const skills = ['Svelte', 'Node.js', 'C++', 'Go'];

	it('should fit developer titles that name a skill on the CV', () => {
		expect(matchJobTitle('Senior Svelte Developer', ['Backend Developer'], skills)).toEqual({
			kind: 'skill',
			label: 'Svelte'
		});
		expect(matchJobTitle('Node.js Engineer', [], skills)?.label).toBe('Node.js');
		expect(matchJobTitle('C++ Programmer', [], skills)?.label).toBe('C++');
	});

	it('should not fit non-developer titles or partial words', () => {
		expect(matchJobTitle('Svelte Evangelist', [], skills)).toBeUndefined();
		expect(matchJobTitle('Google Ads Engineer', [], skills)).toBeUndefined();
		expect(matchJobTitle('Account Executive', ['Backend Developer'], skills)).toBeUndefined();
	});
});

describe('resolveTargetRoles', () => {
	it('should prefer the target roles from preferences', () => {
		expect(resolveTargetRoles([' Backend Developer ', ''], 'Frontend Developer')).toEqual([
			'Backend Developer'
		]);
	});

	it('should fall back to the parts of the CV headline', () => {
		expect(resolveTargetRoles([], 'Frontend Developer | Fullstack Engineer')).toEqual([
			'Frontend Developer',
			'Fullstack Engineer'
		]);
		expect(resolveTargetRoles(undefined, 'Software Developer (Frontend, Backend)')).toEqual([
			'Software Developer',
			'Frontend',
			'Backend'
		]);
		expect(resolveTargetRoles(undefined, undefined)).toEqual([]);
	});
});
