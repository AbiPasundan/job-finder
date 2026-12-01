import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const fixture = (name: string) =>
	readFileSync(
		new URL(`../../src/lib/features/collect-jobs/lib/adapters/fixtures/${name}`, import.meta.url),
		'utf8'
	);

export const REMOTE_OK_BODY = fixture('remoteok.json');
export const WWR_BODY = fixture('weworkremotely.rss');
export const JOBICY_BODY = fixture('jobicy.json');
export const REMOTIVE_BODY = fixture('remotive.json');
export const ARBEITNOW_BODY = fixture('arbeitnow.json');
export const HIMALAYAS_BODY = fixture('himalayas.json');

/** Empty-but-valid bodies for the newer sources; tests that cover them override these. */
export const EXTRA_FEEDS = {
	'https://jobicy.com/**': '{"jobs":[]}',
	'https://remotive.com/**': '{"jobs":[]}',
	'https://www.arbeitnow.com/**': '{"data":[]}',
	// The same-origin job feed relay (netlify/functions/job-feed.ts).
	'**/api/feeds/**': '{"jobs":[]}'
};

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
		for (const [url, body] of Object.entries(EXTRA_FEEDS)) {
			await page.route(url, (route) =>
				route.fulfill({ body, contentType: 'application/json', headers: cors })
			);
		}
		await use(page);
	}
});

export { expect };
export type { Page } from '@playwright/test';
