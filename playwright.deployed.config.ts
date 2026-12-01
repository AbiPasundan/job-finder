import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against a deployed site (preview or production), run by CI after each deploy:
 * `DEPLOY_URL=https://… npx playwright test -c playwright.deployed.config.ts`.
 * Unlike the E2E suite they use the real Netlify headers and the live job feeds.
 */
const baseURL = process.env.DEPLOY_URL;
if (!baseURL) throw new Error('Set DEPLOY_URL to the deployed site URL.');

export default defineConfig({
	testDir: 'tests/deployed',
	reporter: 'list',
	retries: 1,
	use: { baseURL, trace: 'retain-on-failure' },
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
