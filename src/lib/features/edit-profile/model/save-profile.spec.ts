import { beforeEach, describe, expect, it } from 'vitest';
import { candidateProfileRepository, createEmptyProfile } from '#entities/candidate-profile';
import { db } from '#shared/lib/database';
import { saveProfile, validateProfile } from './save-profile';

const ID = '0b6f7c1e-1c1c-4f4e-8a55-0c5b5a9f1a01';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

describe('validateProfile', () => {
	it('should treat blank optional fields as unset and normalize skills', () => {
		const result = validateProfile({
			...createEmptyProfile(),
			fullName: ' Jane ',
			email: '',
			skills: [
				{ name: 'React.js', normalizedName: '' },
				{ name: ' ', normalizedName: '' }
			],
			links: ['', 'https://github.com/jane']
		});

		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.fullName).toBe('Jane');
		expect(result.data.email).toBeUndefined();
		expect(result.data.skills).toEqual([{ name: 'React.js', normalizedName: 'react' }]);
		expect(result.data.links).toEqual(['https://github.com/jane']);
	});

	it('should report errors by field path', () => {
		const result = validateProfile({
			...createEmptyProfile(),
			email: 'not-an-email',
			workExperiences: [
				{ id: ID, company: 'Acme', position: '', isCurrent: false, startDate: '2021-13' }
			]
		});

		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(Object.keys(result.errors).sort()).toEqual([
			'email',
			'fullName',
			'workExperiences.0.position',
			'workExperiences.0.startDate'
		]);
		expect(result.errors.fullName).toBe('This field is required.');
	});
});

describe('saveProfile', () => {
	it('should create the profile once and update it afterwards', async () => {
		const created = await saveProfile({ ...createEmptyProfile(), fullName: 'Jane' }, undefined);
		expect(created.ok).toBe(true);
		if (!created.ok) return;

		const updated = await saveProfile(
			{ ...createEmptyProfile(), fullName: 'Jane Doe', summary: 'Hello' },
			created.profile.id
		);
		expect(updated.ok && updated.profile.summary).toBe('Hello');
		expect(await candidateProfileRepository.count()).toBe(1);
	});

	it('should write nothing when the draft is invalid', async () => {
		expect((await saveProfile(createEmptyProfile(), undefined)).ok).toBe(false);
		expect(await candidateProfileRepository.count()).toBe(0);
	});
});
