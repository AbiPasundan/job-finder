import { expect, test } from './fixtures';

const PAGES = [
	{ link: 'Dashboard', path: '/', heading: 'Dashboard' },
	{ link: 'Discover Jobs', path: '/discover', heading: 'Discover Jobs' },
	{ link: 'Recommendations', path: '/recommendations', heading: 'Recommendations' },
	{ link: 'Saved Jobs', path: '/saved', heading: 'Saved Jobs' },
	{ link: 'Applications', path: '/applications', heading: 'Applications' },
	{ link: 'My CV', path: '/cv', heading: 'My CV' },
	{ link: 'Preferences', path: '/preferences', heading: 'Preferences' },
	{ link: 'Sources', path: '/sources', heading: 'Sources' },
	{ link: 'Settings', path: '/settings', heading: 'Settings' }
];

test('should open every primary page from the sidebar', async ({ page }) => {
	await page.goto('/');
	const navigation = page.getByRole('complementary', { name: 'Main navigation' });

	for (const target of PAGES) {
		// The Sources link also announces source health, so match the start of the name.
		await navigation.getByRole('link', { name: new RegExp(`^${target.link}`) }).click();

		await expect(page).toHaveURL(target.path);
		await expect(page.getByRole('heading', { level: 1, name: target.heading })).toBeVisible();
	}
});

test('should mark the current page in the sidebar and the breadcrumb', async ({ page }) => {
	await page.goto('/applications');

	const current = page
		.getByRole('complementary', { name: 'Main navigation' })
		.getByRole('link', { name: 'Applications', exact: true });
	await expect(current).toHaveAttribute('aria-current', 'page');
	await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveText(
		/Workspace\s*Applications/
	);
});

test('should load a nested route directly and keep its parent active', async ({ page }) => {
	await page.goto('/sources/history');

	await expect(page.getByRole('heading', { level: 1, name: 'Collection History' })).toBeVisible();
	await expect(
		page
			.getByRole('complementary', { name: 'Main navigation' })
			.getByRole('link', { name: /^Sources/ })
	).toHaveAttribute('aria-current', 'page');
});

test('should open Discover Jobs with the term typed into the header search', async ({ page }) => {
	await page.goto('/');

	const search = page.getByRole('searchbox', { name: 'Search jobs' });
	await expect(search).toBeVisible();
	await page.keyboard.press('ControlOrMeta+k');
	await expect(search).toBeFocused();
	await search.fill('svelte developer');
	await search.press('Enter');

	await expect(page).toHaveURL('/discover?q=svelte%20developer');
	await expect(page.getByRole('heading', { level: 1, name: 'Discover Jobs' })).toBeVisible();
});

test.describe('on a phone', () => {
	test.use({ viewport: { width: 390, height: 780 } });

	test('should reach pages through the navigation drawer', async ({ page }) => {
		await page.goto('/');
		const navigation = page.getByRole('complementary', { name: 'Main navigation' });
		await expect(navigation).toBeHidden();

		await page.getByRole('button', { name: 'Open navigation' }).click();
		await expect(navigation).toBeVisible();
		await navigation.getByRole('link', { name: 'Saved Jobs', exact: true }).click();

		await expect(page.getByRole('heading', { level: 1, name: 'Saved Jobs' })).toBeVisible();
		await expect(navigation).toBeHidden();
	});

	test('should not scroll horizontally', async ({ page }) => {
		await page.goto('/applications');

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - document.documentElement.clientWidth
		);
		expect(overflow).toBe(0);
	});
});
