import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

test('should upload a CV, review the extracted profile and keep it after a reload', async ({
	page
}) => {
	await page.goto('/cv');
	await expect(page.getByText('No CV uploaded')).toBeVisible();

	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);

	await expect(page.getByRole('status').filter({ hasText: 'added to empty fields' })).toBeVisible();
	const name = page.getByLabel('Full name');
	await expect(name).toHaveValue('Jane Doe');
	await expect(page.getByLabel('Email')).toHaveValue('jane.doe@example.com');
	await expect(page.getByRole('list', { name: 'Skills' })).toContainText('TypeScript');

	// Extracted data is only a suggestion until the user saves it.
	await name.fill('Jane Q. Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();

	await page.reload();
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Q. Doe');
	const versions = page.getByRole('list', { name: 'CV versions' });
	await expect(versions).toContainText('sample');
	await expect(versions).toContainText('Active');
});

test('should reject an unsupported file without storing it', async ({ page }) => {
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles({
		name: 'notes.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('hello')
	});

	await expect(page.getByRole('alert')).toHaveText('Please upload a PDF or DOCX file.');
	await expect(page.getByText('No CV uploaded')).toBeVisible();
});

test('should not save a profile without a name', async ({ page }) => {
	await page.goto('/cv');
	await page.getByRole('button', { name: 'Save profile' }).click();

	await expect(page.getByLabel('Full name')).toHaveAttribute('aria-invalid', 'true');
	await expect(page.getByLabel('Full name')).toBeFocused();
});
