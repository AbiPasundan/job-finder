import { expect, test } from '@playwright/test';

test('should render the dashboard when the application starts', async ({ page }) => {
	await page.goto('/');

	await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
});

test('should show a not-found page for an unknown route', async ({ page }) => {
	await page.goto('/this-route-does-not-exist');

	await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
});
