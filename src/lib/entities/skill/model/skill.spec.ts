import { describe, expect, it } from 'vitest';
import { findSkillsInText, getSkillLabel, normalizeSkill } from './skill';

describe('normalizeSkill', () => {
	it('should map known spellings to one key and normalize unknown skills', () => {
		expect(normalizeSkill('React.js')).toBe('react');
		expect(normalizeSkill(' ReactJS ')).toBe('react');
		expect(normalizeSkill('Node')).toBe('nodejs');
		expect(normalizeSkill('Some   Niche Tool')).toBe('some niche tool');
	});

	it('should return the vocabulary label when known', () => {
		expect(getSkillLabel('postgres')).toBe('PostgreSQL');
		expect(getSkillLabel(' Niche ')).toBe('Niche');
	});
});

describe('findSkillsInText', () => {
	it('should find skills with symbols and prefer the longest spelling', () => {
		expect(
			findSkillsInText('Built apps in React Native, React.js and C# with Node.js; used C++.')
		).toEqual(['React Native', 'React', 'C#', 'Node.js', 'C++']);
	});

	it('should not match skills inside other words', () => {
		expect(findSkillsInText('Gopher javascripting going')).toEqual([]);
		expect(findSkillsInText('Skills: Go, SQL.')).toEqual(['Go', 'SQL']);
		expect(findSkillsInText('I go to the rest of the express meetings')).toEqual([]);
		expect(findSkillsInText('golang, RESTful, Express')).toEqual(['Go', 'REST APIs', 'Express']);
	});
});
