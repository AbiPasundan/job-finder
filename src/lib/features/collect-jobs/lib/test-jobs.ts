import type { NormalizedJobInput } from '../model/collection.types';

/** Test helper: a valid normalized listing with overridable fields. */
export function makeJobInput(overrides: Partial<NormalizedJobInput> = {}): NormalizedJobInput {
	const id = overrides.externalId ?? 'ext-1';
	return {
		externalId: id,
		title: 'Frontend Developer',
		company: 'Acme Inc.',
		description: '<p>Svelte</p>',
		descriptionText: 'Svelte',
		location: { raw: 'Worldwide', isWorldwide: true },
		workMode: 'REMOTE',
		employmentType: 'FULL_TIME',
		experienceLevel: 'UNKNOWN',
		requirements: { skills: ['Svelte'], qualifications: [] },
		applicationUrl: `https://jobs.example.com/${id}`,
		sourceUrl: `https://jobs.example.com/${id}`,
		rawData: { id },
		...overrides
	};
}
