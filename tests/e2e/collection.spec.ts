import { expect, test } from './fixtures';

test('should collect automatically at startup and show the actual results', async ({ page }) => {
	await page.goto('/sources');
	const lastRun = page.getByTestId('last-run');
	// Each fixture feed holds one listing without a company, which is skipped and reported.
	await expect(lastRun).toContainText('Partially completed');
	await expect(lastRun).toContainText('Found 6');
	await expect(lastRun).toContainText('New 4');
	await expect(lastRun).toContainText('Remote OK: 1 of 3 listing(s) were skipped');
	await expect(page.getByRole('article', { name: 'Remote OK' })).not.toContainText('Never');
});

test.describe('with automatic collection off', () => {
	test.beforeEach(async ({ page }) => {
		await page.addInitScript(() =>
			localStorage.setItem(
				'job-finder:collection-settings',
				JSON.stringify({ version: 1, data: { autoCollect: false, intervalMinutes: 30 } })
			)
		);
	});

	test('should isolate a failing source and retry it on request', async ({ page }) => {
		let failing = true;
		await page.route('https://weworkremotely.com/**', (route) =>
			failing
				? route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' } })
				: route.fallback()
		);
		await page.goto('/sources');
		await expect(page.getByTestId('last-run')).toHaveCount(0);

		await page.getByRole('button', { name: 'Collect now' }).click();
		const lastRun = page.getByTestId('last-run');
		// Two retries with backoff happen before the source is reported as failed.
		await expect(lastRun).toContainText('Partially completed', { timeout: 30_000 });
		await expect(lastRun).toContainText(
			'We Work Remotely: We Work Remotely answered with HTTP 503.'
		);
		const wwr = page.getByRole('article', { name: 'We Work Remotely' });
		await expect(wwr).toContainText('Error');

		failing = false;
		await page.getByRole('button', { name: 'Retry failed' }).click();
		await expect(lastRun).toContainText('New 2');
		await expect(wwr).toContainText('Active');
		await expect(page.getByRole('button', { name: 'Retry failed' })).toHaveCount(0);
	});
});
