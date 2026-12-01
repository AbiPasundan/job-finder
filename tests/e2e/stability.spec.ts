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

/** Adds a profile and an application so pages render their populated layouts. */
async function populate(page: Page): Promise<string> {
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();
	await page.goto('/discover?roles=0');
	await page.getByRole('link', { name: 'Contract Designer' }).click();
	await page.getByRole('button', { name: 'I applied to this job' }).click();
	await page.getByRole('button', { name: 'Track application' }).click();
	await expect(page.getByText('Application tracked.')).toBeVisible();
	return new URL(page.url()).pathname;
}

test('should load every page without runtime errors', async ({ page }) => {
	// Visits every page with data; slow CI runners need more than the default 30 s.
	test.slow();
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(`${page.url()}: ${error.message}`));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(`${page.url()}: ${message.text()}`);
	});
	const jobPage = await populate(page);
	for (const path of [...PAGES, jobPage]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await page.waitForLoadState('networkidle');
	}
	expect(errors).toEqual([]);
});

for (const viewport of [
	{ name: 'phone', width: 390, height: 844 },
	{ name: 'tablet', width: 820, height: 1180 }
]) {
	test.describe(`on a ${viewport.name}`, () => {
		test.use({ viewport });

		test('should fit every page without horizontal scrolling', async ({ page }) => {
			// Visits every page with data; slow CI runners need more than the default 30 s.
			test.slow();
			const jobPage = await populate(page);
			const overflowing: string[] = [];
			for (const path of [...PAGES, jobPage]) {
				await page.goto(path);
				await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
				await page.waitForLoadState('networkidle');
				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth
				);
				if (overflow > 0) overflowing.push(`${path} (+${overflow}px)`);
			}
			expect(overflowing).toEqual([]);
		});
	});
}

test('should be usable with the keyboard alone', async ({ page }) => {
	await page.goto('/discover');
	await expect(page.getByRole('list', { name: 'Jobs' }).getByRole('article')).toHaveCount(4);

	// The first Tab reaches the skip link, which moves focus to the main content.
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'Skip to main content' });
	await expect(skip).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('#main-content')).toBeFocused();

	// The header search is reachable by shortcut and submits with Enter.
	await page.keyboard.press('Control+k');
	await expect(page.getByRole('searchbox', { name: 'Search jobs' })).toBeFocused();
	await page.keyboard.type('designer');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL('/discover?q=designer');

	// A job opens from its focused link, and the save toggle works from the keyboard.
	const link = page.getByRole('link', { name: 'Contract Designer' });
	await link.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contract Designer');
	const save = page.getByRole('button', { name: 'Save', exact: true });
	await save.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');

	// Dialogs keep focus inside and close with Escape, returning focus to the opener.
	const opener = page.getByRole('button', { name: 'I applied to this job' });
	await opener.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Record your application' });
	await expect(dialog).toBeVisible();
	await page.keyboard.press('Tab');
	await expect(dialog.locator(':focus')).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(opener).toBeFocused();
});
