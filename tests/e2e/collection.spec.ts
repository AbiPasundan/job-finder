import {
	ARBEITNOW_BODY,
	expect,
	HIMALAYAS_BODY,
	JOBICY_BODY,
	REMOTIVE_BODY,
	test
} from './fixtures';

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

test('should collect from Jobicy, Remotive and Arbeitnow and credit each source', async ({
	page
}) => {
	const cors = { 'Access-Control-Allow-Origin': '*' };
	for (const [url, body] of [
		['https://jobicy.com/**', JOBICY_BODY],
		['https://remotive.com/**', REMOTIVE_BODY],
		['https://www.arbeitnow.com/**', ARBEITNOW_BODY]
	]) {
		await page.route(url, (route) =>
			route.fulfill({ body, contentType: 'application/json', headers: cors })
		);
	}
	await page.goto('/sources');
	await expect(page.getByTestId('last-run')).toContainText('Partially completed');
	// Remotive asks for at most ~4 requests a day: it now waits before it can be requested again.
	await expect(page.getByRole('article', { name: 'Remotive' })).toContainText('Next allowed');

	// Arbeitnow is off by default (TASKS.md D20). A second run collects it and skips the sources
	// still inside their minimum interval.
	const arbeitnow = page.getByRole('article', { name: 'Arbeitnow' });
	await arbeitnow.getByRole('switch', { name: 'Collect from Arbeitnow' }).click();
	await expect(arbeitnow).toContainText('Active');
	await page.getByRole('button', { name: 'Collect now' }).click();
	const progress = page.getByRole('list', { name: 'Collection progress' });
	await expect(progress).toContainText('Remotive');
	await expect(progress).toContainText('Skipped: collected recently');
	await expect(arbeitnow).not.toContainText('Never');

	await page.goto('/discover');
	const svelte = page.getByRole('article', { name: 'Svelte Engineer' });
	await expect(svelte).toContainText('Jobicy');
	await expect(page.getByRole('article', { name: 'Frontend Engineer', exact: true })).toContainText(
		'Remotive'
	);
	await expect(
		page.getByRole('article', { name: 'Senior Backend Developer (m/w/d)' })
	).toContainText('Arbeitnow');

	await page.getByRole('link', { name: 'Svelte Engineer' }).click();
	await expect(page.getByRole('link', { name: /Apply on original site/ })).toHaveAttribute(
		'href',
		'https://jobicy.com/jobs/200001-senior-svelte-engineer'
	);
});

test('should collect Himalayas through the relay and hide expired jobs until asked', async ({
	page
}) => {
	await page.route('**/api/feeds/himalayas', (route) =>
		route.fulfill({ body: HIMALAYAS_BODY, contentType: 'application/json' })
	);
	await page.goto('/sources');
	await expect(page.getByRole('article', { name: 'Himalayas' })).not.toContainText('Never', {
		timeout: 30_000
	});

	await page.goto('/discover');
	const current = page.getByRole('article', { name: 'Svelte Platform Engineer' });
	await expect(current).toContainText('Himalayas');
	// The analyst listing expired on 2026-11-30: hidden by default.
	const expired = page.getByRole('article', { name: 'Contract Data Analyst' });
	await expect(expired).toHaveCount(0);

	await page.getByText('Filters', { exact: true }).click();
	await page.getByRole('checkbox', { name: 'Show expired jobs' }).check();
	await expect(expired).toContainText('Expired');
	await page.getByRole('button', { name: 'Save: Contract Data Analyst' }).click();
	await expect(page.getByText('Job saved.')).toBeVisible();

	// Saved jobs stay accessible after they expire.
	await page.goto('/saved');
	await expect(expired).toBeVisible();

	await page.goto('/discover');
	await page.getByRole('link', { name: 'Svelte Platform Engineer' }).click();
	await expect(page.getByRole('link', { name: /Apply on original site/ })).toHaveAttribute(
		'href',
		'https://himalayas.app/companies/acme/jobs/svelte-platform-engineer?utm_source=himalayas&utm_medium=api'
	);
	await expect(
		page.getByRole('link', { name: /View original listing on Himalayas/ })
	).toHaveAttribute('href', 'https://himalayas.app/companies/acme/jobs/svelte-platform-engineer');
});
