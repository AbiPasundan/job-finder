import AxeBuilder from '@axe-core/playwright';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from './fixtures';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

const PAGES = [
	'/',
	'/discover',
	'/recommendations',
	'/saved',
	'/applications',
	'/cv',
	'/preferences',
	'/sources',
	'/sources/history',
	'/settings'
];

async function audit(page: Page) {
	const { violations } = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		.analyze();
	return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test('should have no WCAG A/AA violations on any page with data', async ({ page }) => {
	// Visits every page with data; slow CI runners need more than the default 30 s.
	test.slow();
	// Populate: a profile, a saved job and an application, so lists, badges and tables render.
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();
	await page.goto('/discover?roles=0');
	await page.getByRole('button', { name: 'Save: Junior Frontend Engineer' }).click();
	await page.getByRole('link', { name: 'Contract Designer' }).click();
	await page.getByRole('button', { name: 'I applied to this job' }).click();
	await page.getByRole('button', { name: 'Track application' }).click();
	await expect(page.getByText('Application tracked.')).toBeVisible();
	const jobPage = page.url().replace(/^https?:\/\/[^/]+/, '');

	const problems: Record<string, string[]> = {};
	for (const path of [...PAGES, jobPage]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await page.waitForLoadState('networkidle');
		const found = await audit(page);
		if (found.length > 0) problems[path] = found;
	}
	expect(problems).toEqual({});
});

test('should keep dialogs accessible', async ({ page }) => {
	await page.goto('/settings');
	await page.getByRole('button', { name: 'Reset all data…' }).click();
	await expect(page.getByRole('dialog', { name: 'Reset all application data?' })).toBeVisible();
	expect(await audit(page)).toEqual([]);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);
});
