import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

test('should summarise collected jobs and sources, and follow later changes', async ({ page }) => {
	await page.goto('/');
	// The startup collection stores the four valid fixture jobs.
	await expect(page.getByText('Total jobs')).toBeVisible();
	const totalCard = page.locator('div.rounded-card', { hasText: 'Total jobs' });
	await expect(totalCard.locator('p.text-3xl')).toHaveText('4');
	await expect(totalCard).toContainText('4 new in the last 7 days');
	await expect(page.getByRole('list', { name: 'Recent jobs' }).getByRole('listitem')).toHaveCount(
		4
	);
	await expect(page.getByRole('list', { name: 'Source status' })).toContainText('Remote OK');
	await expect(page.getByText('Last collection: Partially completed')).toBeVisible();
	await expect(page.getByRole('link', { name: 'Add your profile' })).toBeVisible();
	// The skipped fixture listings make the run partial, which the header flags.
	await expect(
		page.getByRole('link', { name: 'Collection activity, the latest run reported problems' })
	).toBeVisible();

	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();
	// The sidebar now shows the saved profile instead of the setup prompt.
	await expect(page.getByRole('complementary')).toContainText('Jane Doe');

	await page.goto('/');
	await expect(page.getByRole('link', { name: 'Add your profile' })).toHaveCount(0);
});

test('should list collection runs with their errors', async ({ page }) => {
	await page.goto('/sources/history');
	const runs = page.getByRole('list', { name: 'Collection runs' }).getByRole('listitem');
	await expect(runs).toHaveCount(1);
	await expect(runs.first()).toContainText('Partially completed');
	await expect(runs.first()).toContainText('New 4');

	await runs.first().locator('summary').click();
	const errors = page.getByRole('region', { name: 'Errors' });
	await expect(errors).toContainText('Remote OK');
	await expect(errors).toContainText('VALIDATION_ERROR');
	await expect(errors).toContainText('1 of 3 listing(s) were skipped');
	await expect(errors).toContainText('We Work Remotely');
});
