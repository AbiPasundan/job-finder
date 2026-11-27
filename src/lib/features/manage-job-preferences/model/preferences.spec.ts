import { beforeEach, describe, expect, it } from 'vitest';
import { jobPreferenceRepository } from '#entities/job-preference';
import { db } from '#shared/lib/database';
import {
	DEFAULT_PREFERENCE_DRAFT,
	savePreferences,
	toPreferenceDraft,
	validatePreferences,
	type PreferenceDraft
} from './preferences';

beforeEach(async () => {
	await db.delete();
	await db.open();
});

const draft = (changes: Partial<PreferenceDraft>): PreferenceDraft => ({
	...DEFAULT_PREFERENCE_DRAFT,
	...changes
});

describe('validatePreferences', () => {
	it('should turn the form into a preference record', () => {
		const result = validatePreferences(
			draft({
				targetRoles: 'Frontend Developer, frontend developer, UI Engineer',
				targetCountries: ' Indonesia ',
				excludedKeywords: 'crypto,,gambling',
				workModes: ['REMOTE'],
				minSalary: '60000',
				salaryCurrency: 'usd',
				minimumMatchScore: '65',
				includeUnknownInformation: false
			})
		);
		expect(result).toEqual({
			ok: true,
			data: expect.objectContaining({
				targetRoles: ['Frontend Developer', 'UI Engineer'],
				targetCountries: ['Indonesia'],
				preferredLocations: [],
				excludedKeywords: ['crypto', 'gambling'],
				workModes: ['REMOTE'],
				salary: { min: 60000, currency: 'USD', period: 'YEAR' },
				minimumMatchScore: 65,
				includeUnknownInformation: false
			})
		});
	});

	it('should leave salary unset without a minimum', () => {
		const result = validatePreferences(draft({}));
		expect(result.ok && result.data.salary).toBeUndefined();
	});

	it('should report invalid numbers and currency by field', () => {
		const result = validatePreferences(
			draft({ minSalary: '-5', salaryCurrency: 'US', minimumMatchScore: '120' })
		);
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(Object.keys(result.errors).sort()).toEqual([
				'minSalary',
				'minimumMatchScore',
				'salaryCurrency'
			]);
		}
		expect(validatePreferences(draft({ minimumMatchScore: '' })).ok).toBe(false);
		expect(validatePreferences(draft({ minimumMatchScore: '7.5' })).ok).toBe(false);
	});
});

describe('savePreferences', () => {
	it('should create once, update afterwards and keep fields the form does not edit', async () => {
		const created = await savePreferences(draft({ targetRoles: 'Designer' }));
		expect(created.ok).toBe(true);
		if (!created.ok) return;
		const withSkills = await jobPreferenceRepository.update(created.preference.id, {
			requiredSkills: ['Figma']
		});

		const updated = await savePreferences(
			{ ...toPreferenceDraft(withSkills), minimumMatchScore: '80' },
			withSkills
		);
		expect(updated.ok).toBe(true);
		expect(await jobPreferenceRepository.count()).toBe(1);
		expect(await jobPreferenceRepository.getActive()).toMatchObject({
			targetRoles: ['Designer'],
			requiredSkills: ['Figma'],
			minimumMatchScore: 80
		});
	});

	it('should write nothing when invalid', async () => {
		expect((await savePreferences(draft({ minimumMatchScore: 'abc' }))).ok).toBe(false);
		expect(await jobPreferenceRepository.count()).toBe(0);
	});
});
