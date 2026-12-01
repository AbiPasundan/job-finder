import { expect, test } from './fixtures';

// The mocked feeds yield four valid jobs at startup: two from Remote OK, two from We Work Remotely.
const jobs = (page: import('./fixtures').Page) =>
	page.getByRole('list', { name: 'Jobs' }).getByRole('article');

test('should search, filter, combine and clear on collected jobs', async ({ page }) => {
	await page.goto('/discover');
	await expect(jobs(page)).toHaveCount(4);

	await page.getByRole('searchbox', { name: 'Search keywords' }).fill('svelte');
	await page.getByRole('button', { name: 'Search', exact: true }).click();
	await expect(page).toHaveURL(/q=svelte/);
	await expect(jobs(page)).toHaveCount(1);
	await expect(jobs(page)).toContainText('Senior Svelte Developer');

	await page.getByRole('button', { name: 'Clear search' }).click();
	await expect(jobs(page)).toHaveCount(4);

	await page.getByText('Filters', { exact: true }).click();
	await page.getByLabel('Contract', { exact: true }).check();
	await expect(jobs(page)).toHaveCount(1);
	await expect(jobs(page)).toContainText('Contract Designer');

	// Combining with another source leaves nothing: the contract job is from We Work Remotely.
	await page.getByLabel('Remote OK', { exact: true }).check();
	await expect(page.getByText('No jobs match your search')).toBeVisible();

	await page.getByRole('button', { name: 'Clear search and filters' }).click();
	await expect(jobs(page)).toHaveCount(4);
	await expect(page).toHaveURL('/discover');
});

test('should keep the search in the URL and sort by salary', async ({ page }) => {
	await page.goto('/discover?location=usa&sort=salary');
	await expect(jobs(page)).toHaveCount(3); // two worldwide jobs + the "USA Only" one
	await page.reload();
	await expect(page.getByLabel('Location')).toHaveValue('usa');
	await expect(jobs(page).first()).toContainText('Senior Svelte Developer');
});

test('should show job details safely and keep a saved job after a reload', async ({ page }) => {
	await page.goto('/discover');
	await page.getByRole('link', { name: 'Senior Svelte Developer' }).click();

	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Senior Svelte Developer');
	await expect(page.getByText(/90K.*120K\/year/)).toBeVisible();
	await expect(page.getByText('We build with Svelte & Node.js.')).toBeVisible();
	await expect(page.locator('main script')).toHaveCount(0);
	await expect(page.locator('main')).not.toContainText('alert(1)');

	const apply = page.getByRole('link', { name: 'Apply on original site' });
	await expect(apply).toHaveAttribute(
		'href',
		'https://remoteOK.com/remote-jobs/remote-senior-svelte-developer-acme-1000001'
	);
	await expect(apply).toHaveAttribute('target', '_blank');
	await expect(apply).toHaveAttribute('rel', 'noopener noreferrer');
	await expect(
		page.getByRole('link', { name: 'View original listing on Remote OK' })
	).toBeVisible();

	await page.getByRole('button', { name: 'Save' }).click();
	await expect(page.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
	await page.reload();
	await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();

	await page.goto('/discover?statuses=SAVED');
	await expect(jobs(page)).toHaveCount(1);
	await expect(jobs(page)).toContainText('Saved');
});

test('should show a not-found state for an unknown job', async ({ page }) => {
	await page.goto('/jobs/00000000-0000-4000-8000-000000000000');
	await expect(page.getByText('Job not found')).toBeVisible();
});
