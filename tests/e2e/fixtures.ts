import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const fixture = (name: string) =>
	readFileSync(
		new URL(`../../src/lib/features/collect-jobs/lib/adapters/fixtures/${name}`, import.meta.url),
		'utf8'
	);

export const REMOTE_OK_BODY = fixture('remoteok.json');
export const WWR_BODY = fixture('weworkremotely.rss');

/**
 * Every test gets mocked job feeds: the app collects automatically at startup, and tests must
 * never depend on, or send traffic to, the live job boards (COLLECTION_STRATEGY.md §19).
 */
export const test = base.extend({
	page: async ({ page }, use) => {
		const cors = { 'Access-Control-Allow-Origin': '*' };
		await page.route('https://remoteok.com/api', (route) =>
			route.fulfill({ body: REMOTE_OK_BODY, contentType: 'application/json', headers: cors })
		);
		await page.route('https://weworkremotely.com/**', (route) =>
			route.fulfill({ body: WWR_BODY, contentType: 'application/rss+xml', headers: cors })
		);
		await use(page);
	}
});

export { expect };
export type { Page } from '@playwright/test';
