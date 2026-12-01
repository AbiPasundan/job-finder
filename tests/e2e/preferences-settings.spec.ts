import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

test('should save preferences, keep them after a reload and use them for matching', async ({
	page
}) => {
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByLabel('Years of experience').fill('3');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();
	await page.reload();
	await expect(page.getByLabel('Years of experience')).toHaveValue('3');

	await page.goto('/preferences');
	await expect(page.getByText('No preferences saved yet')).toBeVisible();
	await page.getByLabel('Minimum match score for recommendations').fill('150');
	await page.getByRole('button', { name: 'Save preferences' }).click();
	await expect(page.getByText('Enter a whole number from 0 to 100.')).toBeVisible();

	await page.getByLabel('Minimum match score for recommendations').fill('50');
	await page.getByLabel('Target job titles and roles').fill('Frontend Developer');
	await page.getByLabel('Remote').check();
	await page.getByLabel('Excluded keywords').fill('svelte');
	await page.getByRole('button', { name: 'Save preferences' }).click();
	await expect(page.getByText('Preferences saved. Matches are being updated.')).toBeVisible();

	await page.reload();
	await expect(page.getByLabel('Target job titles and roles')).toHaveValue('Frontend Developer');
	await expect(page.getByLabel('Remote')).toBeChecked();
	await expect(page.getByLabel('Minimum match score for recommendations')).toHaveValue('50');

	// The excluded keyword hides the Svelte job from Discover by default and keeps it out of the
	// best matches, with the reason shown.
	await page.goto('/discover');
	await expect(page.getByRole('link', { name: 'Junior Frontend Engineer' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Senior Svelte Developer' })).toHaveCount(0);
	await page.getByLabel('Only jobs that fit my target roles and preferences').uncheck();
	await page.getByRole('link', { name: 'Senior Svelte Developer' }).click();
	await expect(page.getByText('Excluded from best matches')).toBeVisible();
	await expect(page.getByText('Contains the excluded keyword "svelte".')).toBeVisible();
	await page.goto('/');
	await expect(page.getByRole('list', { name: 'Top matches' })).not.toContainText(
		'Senior Svelte Developer'
	);
});

test('should keep settings and manage sources from the settings page', async ({ page }) => {
	await page.goto('/settings');
	await page.getByLabel('Jobs loaded per page').selectOption('10');
	await expect(page.getByText('Display settings saved.')).toBeVisible();
	await page.getByRole('switch', { name: 'Collect automatically' }).click();
	await page.getByRole('switch', { name: 'Collect from Remote OK' }).click();
	await expect(page.getByText('Remote OK disabled.')).toBeVisible();

	await page.reload();
	await expect(page.getByLabel('Jobs loaded per page')).toHaveValue('10');
	await expect(page.getByRole('switch', { name: 'Collect automatically' })).toHaveAttribute(
		'aria-checked',
		'false'
	);
	await page.goto('/sources');
	await expect(page.getByRole('article', { name: 'Remote OK' })).toContainText('Paused');
	await expect(page.getByText('Storage')).toHaveCount(0);
});

test('should reset all data only after explicit confirmation', async ({ page }) => {
	await page.goto('/discover');
	await page.getByRole('button', { name: 'Save: Contract Designer' }).click();

	await page.goto('/settings');
	await expect(page.getByText(/Jobs\s*4/)).toBeVisible();
	await page.getByRole('button', { name: 'Reset all data…' }).click();
	const dialog = page.getByRole('dialog', { name: 'Reset all application data?' });
	await expect(dialog).toContainText('Your CV files and candidate profile');
	const confirm = dialog.getByRole('button', { name: 'Delete all data' });
	await expect(confirm).toBeDisabled();
	await dialog.getByLabel('I understand that all my data will be deleted').check();
	await Promise.all([page.waitForEvent('load'), confirm.click()]);

	// After the reload the startup collection runs again; the saved state is gone.
	await page.goto('/saved');
	await expect(page.getByText('No saved jobs')).toBeVisible();
});
