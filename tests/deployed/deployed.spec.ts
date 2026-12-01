import { expect, test, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const SAMPLE_PDF = fileURLToPath(
	new URL('../../src/lib/features/upload-cv/lib/fixtures/sample.pdf', import.meta.url)
);

const ROUTES = [
	['/', 'Dashboard'],
	['/discover', 'Discover Jobs'],
	['/saved', 'Saved Jobs'],
	['/applications', 'Applications'],
	['/cv', 'My CV'],
	['/preferences', 'Preferences'],
	['/sources', 'Sources'],
	['/sources/history', 'Collection History'],
	['/settings', 'Settings']
] as const;

function collectErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		// Netlify injects its "Powered by Netlify" badge on free plans as an `about:srcdoc` iframe
		// whose inline script our CSP blocks; Netlify documents that nothing else is affected
		// (docs.netlify.com/manage/projects/powered-by-netlify-badge). The app creates no srcdoc
		// frames, so every other error still fails the test.
		if (message.location().url === 'about:srcdoc') return;
		if (message.type() === 'error') errors.push(message.text());
	});
	return errors;
}

test('should serve every route directly, with security and cache headers', async ({ page }) => {
	const errors = collectErrors(page);
	for (const [path, heading] of ROUTES) {
		const response = await page.goto(path);
		expect(response?.status(), path).toBe(200);
		await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
	}
	const response = await page.goto('/');
	const headers = response!.headers();
	expect(headers['x-frame-options']).toBe('DENY');
	expect(headers['x-content-type-options']).toBe('nosniff');
	expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
	await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveAttribute(
		'content',
		/script-src 'self' 'sha256-/
	);

	const asset = await page.evaluate(
		() =>
			performance
				.getEntriesByType('resource')
				.map((entry) => entry.name)
				.find((name) => name.includes('/_app/immutable/')) ?? ''
	);
	const assetResponse = await page.request.get(asset);
	expect(assetResponse.headers()['cache-control']).toContain('immutable');

	await page.goto('/this-route-does-not-exist');
	await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
	expect(errors).toEqual([]);
});

test('should collect from the live supported sources', async ({ page }) => {
	await page.goto('/sources');
	const lastRun = page.getByTestId('last-run');
	// The startup collection runs on its own; a COMPLETED or PARTIAL run proves CORS and CSP allow it.
	await expect(lastRun).toContainText(/Completed|Partially completed/, { timeout: 90_000 });
	await expect(lastRun).not.toContainText('Found 0');
});

test('should relay Himalayas through the cached job feed function only', async ({
	page,
	request
}) => {
	const first = await request.get('/api/feeds/himalayas');
	expect(first.status()).toBe(200);
	const body = await first.json();
	expect(body.source).toBe('himalayas');
	expect(body.jobs.length).toBeGreaterThan(0);
	// The CDN shares one response, so a repeat request does not reach Himalayas again.
	const second = await request.get('/api/feeds/himalayas');
	expect(second.headers()['cache-status'] ?? '').toMatch(/hit/i);

	// Not an open proxy, and the SPA fallback does not answer for the relay.
	expect((await request.get('/api/feeds/workingnomads')).status()).toBe(404);
	expect((await request.get('/api/feeds/himalayas?url=https://example.com')).status()).toBe(200);

	await page.goto('/sources');
	await expect(page.getByTestId('last-run')).toContainText(/Completed|Partially completed/, {
		timeout: 90_000
	});
	await expect(page.getByRole('article', { name: 'Himalayas' })).not.toContainText('Never');
});

test('should keep data in IndexedDB and read a PDF CV under the production policy', async ({
	page
}) => {
	const errors = collectErrors(page);
	await page.goto('/cv');
	await page.locator('input[type="file"]').setInputFiles(SAMPLE_PDF);
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');
	await page.getByRole('button', { name: 'Save profile' }).click();
	await expect(page.getByText('Profile saved.')).toBeVisible();

	await page.reload();
	await expect(page.getByLabel('Full name')).toHaveValue('Jane Doe');

	await page.goto('/settings');
	const [download] = await Promise.all([
		page.waitForEvent('download'),
		page.getByRole('button', { name: 'Download full backup (.zip)' }).click()
	]);
	expect(download.suggestedFilename()).toMatch(/\.zip$/);
	expect(errors).toEqual([]);
});
