import { fileURLToPath } from 'node:url';
import { expect, test } from './fixtures';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

test('should back up, reset and fully restore data including the CV file', async ({
	page
}, testInfo) => {
	// Some data worth keeping: a CV with profile, a saved job and a tracked application.
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();
	await // The candidate is a developer: show every job, not only the ones that fit.
	await page.goto('/discover?roles=0');
	await page.getByRole('button', { name: 'Save: Junior Frontend Engineer' }).click();
	await page.getByRole('link', { name: 'Contract Designer' }).click();
	await page.getByRole('button', { name: 'I applied to this job' }).click();
	await page.getByRole('button', { name: 'Track application' }).click();
	await expect(page.getByText('Application tracked.')).toBeVisible();

	await page.goto('/settings');
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download full backup (.zip)' }).click()
	]);
	expect(download.suggestedFilename()).toMatch(/^job-finder-backup-\d{4}-\d{2}-\d{2}\.zip$/);
	const backupPath = testInfo.outputPath('backup.zip');
	await download.saveAs(backupPath);

	await page.getByRole('button', { name: 'Reset all data…' }).click();
	const resetDialog = page.getByRole('dialog', { name: 'Reset all application data?' });
	await expect(resetDialog.getByRole('button', { name: 'Download a backup first' })).toBeVisible();
	await resetDialog.getByLabel('I understand that all my data will be deleted').check();
	await Promise.all([
		page.waitForEvent('load'),
		resetDialog.getByRole('button', { name: 'Delete all data' }).click()
	]);

	await page.goto('/settings');
	await page.getByLabel('Backup file to import').setInputFiles(backupPath);
	const preview = page.getByRole('dialog', { name: 'Review import' });
	const summary = preview.getByRole('table', { name: 'Import summary' });
	await expect(summary.getByRole('row', { name: /^CV files/ })).toContainText('1');
	await expect(summary.getByRole('row', { name: /^Applications/ })).toContainText('1');
	await preview.getByRole('button', { name: /^Import \d+ record\(s\)$/ }).click();
	await expect(page.getByText(/Import finished: \d+ record\(s\) added or updated\./)).toBeVisible();

	await page.goto('/saved');
	await expect(page.getByRole('article', { name: 'Junior Frontend Engineer' })).toBeVisible();
	await page.goto('/applications');
	await expect(page.getByRole('table')).toContainText('Contract Designer');
	await page.goto('/cv');
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await expect(page.getByRole('list', { name: 'CV versions' })).toContainText('sample');

	// Importing the same backup again changes nothing.
	await page.goto('/settings');
	await page.getByLabel('Backup file to import').setInputFiles(backupPath);
	await expect(
		page
			.getByRole('dialog', { name: 'Review import' })
			.getByRole('button', { name: 'Nothing to import' })
	).toBeDisabled();
});

test('should export data without CV files and reject files that are not backups', async ({
	page
}) => {
	await page.goto('/settings');
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Export data only (.json)' }).click()
	]);
	expect(download.suggestedFilename()).toMatch(/\.json$/);

	await page.getByLabel('Backup file to import').setInputFiles({
		name: 'notes.json',
		mimeType: 'application/json',
		buffer: Buffer.from('{"hello":"world"}')
	});
	await expect(
		page.getByText('This file is not a Job Finder backup or it is damaged.')
	).toBeVisible();
	await expect(page.getByRole('dialog', { name: 'Review import' })).toHaveCount(0);
});
