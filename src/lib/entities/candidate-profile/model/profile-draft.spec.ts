import { describe, expect, it } from 'vitest';
import { createEmptyProfile, mergeExtractedProfile, type ExtractedProfile } from './profile-draft';

const ID = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a01';

const extracted: ExtractedProfile = {
	fullName: 'Extracted Name',
	email: 'cv@example.com',
	skills: [
		{ name: 'React', normalizedName: 'react' },
		{ name: 'Svelte', normalizedName: 'svelte' }
	],
	workExperiences: [{ id: ID, company: 'Acme', position: 'Developer', isCurrent: false }],
	education: [],
	languages: [{ name: 'English' }],
	links: ['https://github.com/someone'],
	certifications: [],
	projects: []
};

describe('mergeExtractedProfile', () => {
	it('should fill an empty profile with the extracted data', () => {
		const merged = mergeExtractedProfile(createEmptyProfile(), extracted);

		expect(merged.fullName).toBe('Extracted Name');
		expect(merged.skills).toHaveLength(2);
		expect(merged.links).toEqual(['https://github.com/someone']);
	});

	it('should never overwrite existing values and should skip duplicates', () => {
		const profile = {
			...createEmptyProfile(),
			fullName: 'Edited Name',
			skills: [{ name: 'React.js', normalizedName: 'react', yearsOfExperience: 3 }],
			workExperiences: [{ id: ID, company: 'ACME', position: 'developer', isCurrent: true }]
		};
		const merged = mergeExtractedProfile(profile, extracted);

		expect(merged.fullName).toBe('Edited Name');
		expect(merged.email).toBe('cv@example.com');
		expect(merged.skills.map((skill) => skill.name)).toEqual(['React.js', 'Svelte']);
		expect(merged.skills[0].yearsOfExperience).toBe(3);
		expect(merged.workExperiences).toEqual(profile.workExperiences);
	});
});
