import { describe, expect, it } from 'vitest';
import { findMatchingRole } from './role-match';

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
