import { describe, expect, it } from 'vitest';
import { parseCvText } from './parse-cv';

const CV = `Jane Doe
Frontend Developer
jane.doe@example.com | +62 812-3456-7890 | linkedin.com/in/janedoe
Jakarta, Indonesia

Summary
Frontend developer focused on accessible web apps.

Work Experience
Senior Frontend Developer — Acme Corp
Jan 2021 - Present
• Built a design system in Svelte and TypeScript.
Frontend Developer | Beta Ltd | 03/2018 – 12/2020
• Maintained React dashboards.

Education
Universitas Indonesia
Bachelor of Computer Science, 2014 - 2018

Skills
Frontend: React.js, Svelte, Tailwind
Testing: Playwright, Some Niche Tool

Languages
Indonesian (Native), English - Fluent

Projects
Job Finder
Personal job search app built with SvelteKit and Dexie.

Certifications
AWS Certified Cloud Practitioner`;

describe('parseCvText', () => {
	const result = parseCvText(CV);

	it('should read contact details from the header', () => {
		expect(result.fullName).toBe('Jane Doe');
		expect(result.headline).toBe('Frontend Developer');
		expect(result.email).toBe('jane.doe@example.com');
		expect(result.phone).toBe('+62 812-3456-7890');
		expect(result.links).toEqual(['https://linkedin.com/in/janedoe']);
		expect(result.summary).toBe('Frontend developer focused on accessible web apps.');
	});

	it('should read work experience with periods', () => {
		expect(result.workExperiences).toMatchObject([
			{
				position: 'Senior Frontend Developer',
				company: 'Acme Corp',
				startDate: '2021-01',
				isCurrent: true,
				description: 'Built a design system in Svelte and TypeScript.'
			},
			{
				position: 'Frontend Developer',
				company: 'Beta Ltd',
				startDate: '2018-03',
				endDate: '2020-12',
				isCurrent: false
			}
		]);
	});

	it('should read education', () => {
		expect(result.education).toMatchObject([
			{
				institution: 'Universitas Indonesia',
				degree: 'Bachelor of Computer Science',
				startDate: '2014',
				endDate: '2018'
			}
		]);
	});

	it('should normalize skills from the skills section and the whole text', () => {
		const names = result.skills.map((skill) => skill.name);
		expect(names).toEqual(
			expect.arrayContaining([
				'React',
				'Svelte',
				'Tailwind CSS',
				'Playwright',
				'Some Niche Tool',
				'TypeScript'
			])
		);
		expect(new Set(result.skills.map((skill) => skill.normalizedName)).size).toBe(names.length);
	});

	it('should read languages, projects and certifications', () => {
		expect(result.languages).toEqual([
			{ name: 'Indonesian', proficiency: 'NATIVE' },
			{ name: 'English', proficiency: 'FLUENT' }
		]);
		expect(result.projects).toMatchObject([{ name: 'Job Finder', skills: ['SvelteKit'] }]);
		expect(result.certifications).toEqual(['AWS Certified Cloud Practitioner']);
	});

	it('should leave unknown information empty instead of guessing', () => {
		const empty = parseCvText('lorem ipsum dolor sit amet');
		expect(empty.fullName).toBeUndefined();
		expect(empty.email).toBeUndefined();
		expect(empty.phone).toBeUndefined();
		expect(empty.workExperiences).toEqual([]);
		expect(empty.skills).toEqual([]);
	});
});
