import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

test('should match collected jobs against the saved profile and explain the result', async ({
	page
}) => {
	// Without a profile there is nothing to match against.
	await page.goto('/discover');
	const card = page.getByRole('article', { name: 'Senior Svelte Developer' });
	await expect(card).toBeVisible();
	await expect(card).not.toContainText('%');

	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();

	await page.goto('/discover');
	await expect(card).toContainText(/\d+% · (Excellent|Good|Potential|Low) match/);

	await card.getByRole('link', { name: 'Senior Svelte Developer' }).click();
	const analysis = page.getByRole('list', { name: 'Matched skills' });
	await expect(analysis).toContainText('TypeScript');
	await expect(page.getByRole('list', { name: 'Skills not found in your CV' })).toBeVisible();
	await expect(page.getByText('Eligible', { exact: true })).toBeVisible();
	await expect(page.getByLabel('Category scores')).toContainText('Unknown');
	await expect(page.getByText(/confidence \(\d+% of the criteria/)).toBeVisible();
});
