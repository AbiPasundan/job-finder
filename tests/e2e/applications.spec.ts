import { expect, test } from './fixtures';

test('should list saved jobs, search them and remove one without deleting it', async ({ page }) => {
	await page.goto('/discover');
	await page.getByRole('button', { name: 'Save: Senior Svelte Developer' }).click();
	await page.getByRole('button', { name: 'Save: Junior Frontend Engineer' }).click();
	await expect(page.getByRole('button', { name: 'Saved: Junior Frontend Engineer' })).toBeVisible();

	await page.goto('/saved');
	const jobs = page.getByRole('list', { name: 'Jobs' }).getByRole('article');
	await expect(jobs).toHaveCount(2);
	await page.getByText('Filters', { exact: true }).click();
	await expect(page.getByRole('group', { name: 'Status' })).toHaveCount(0);

	await page.getByRole('searchbox', { name: 'Search keywords' }).fill('svelte');
	await page.getByRole('button', { name: 'Search', exact: true }).click();
	await expect(jobs).toHaveCount(1);

	await page.getByRole('button', { name: 'Saved: Senior Svelte Developer' }).click();
	// The toast appears once the change is stored; reloading earlier can lose it on slow runners.
	await expect(page.getByText('Job removed from saved jobs.')).toBeVisible();
	await page.reload();
	await expect(page.getByText('No jobs match your search')).toBeVisible();
	await page.goto('/discover');
	await expect(page.getByRole('article', { name: 'Senior Svelte Developer' })).toBeVisible();
});

test('should track an application from the job page through the pipeline', async ({ page }) => {
	await page.goto('/discover');
	await page.getByRole('link', { name: 'Contract Designer' }).click();

	await page.getByLabel('Status').selectOption('INTERESTED');
	await expect(page.getByText('Marked as interested.')).toBeVisible();

	await page.getByRole('button', { name: 'I applied to this job' }).click();
	const dialog = page.getByRole('dialog', { name: 'Record your application' });
	await dialog.getByLabel('Applied on').fill('2026-11-20');
	await dialog.getByLabel('Notes (optional)').fill('Sent portfolio');
	await page.getByRole('button', { name: 'Track application' }).click();
	await expect(page.getByText('Application tracked.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Update status' })).toBeVisible();

	await page.goto('/applications');
	await expect(page.getByText('Total applications')).toBeVisible();
	const table = page.getByRole('table');
	await expect(table).toContainText('Contract Designer');
	await expect(table).toContainText('Applied');

	await page.getByRole('button', { name: 'Open application: Contract Designer' }).click();
	const panel = page.getByRole('dialog', { name: 'Contract Designer' });
	await expect(panel.getByLabel('Notes')).toHaveValue('Sent portfolio');
	await expect(panel.getByRole('link', { name: 'Original listing' })).toHaveAttribute(
		'rel',
		'noopener noreferrer'
	);
	await panel.getByLabel('New status').selectOption('INTERVIEW');
	await panel.getByLabel('What happened (optional)').fill('Portfolio review booked');
	await panel.getByRole('button', { name: 'Update status' }).click();
	await expect(page.getByText('Status changed to Interview.')).toBeVisible();
	await expect(panel).toContainText('Portfolio review booked');

	await page.reload();
	await expect(page.getByRole('table')).toContainText('Interview');
	await page.getByRole('button', { name: /^Withdrawn/ }).click();
	await expect(page.getByText('No applications match these filters.')).toBeVisible();
	await page.getByRole('button', { name: /^Interview/ }).click();
	await expect(page.getByRole('table')).toContainText('Contract Designer');

	// The job page reflects the application stage.
	await page.goto('/discover?statuses=INTERVIEW');
	await expect(page.getByRole('article', { name: 'Contract Designer' })).toContainText('Interview');
});
