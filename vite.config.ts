import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import packageJson from './package.json' with { type: 'json' };

export default defineConfig({
	define: {
		__APP_VERSION__: JSON.stringify(packageJson.version)
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Browser-only, local-first MVP: every route is served through the SPA fallback page.
			// Netlify serves it for unknown paths via static/_redirects.
			adapter: adapter({ fallback: '200.html' }),

			// Content-Security-Policy as a <meta> tag with hashes of SvelteKit's inline bootstrap
			// script, so no inline script other than SvelteKit's own can run. Directives that a
			// <meta> tag cannot carry (frame-ancestors) are sent as headers by netlify.toml.
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					// Svelte and the dialog/transition code set inline style attributes.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self'],
					// Supported public job feeds (COLLECTION_STRATEGY.md §2.2).
					'connect-src': [
						'self',
						'https://remoteok.com',
						'https://weworkremotely.com',
						'https://jobicy.com',
						'https://www.arbeitnow.com',
						'https://remotive.com'
					],
					// pdf.js runs in a same-origin worker; CV previews are local blob: URLs.
					'worker-src': ['self', 'blob:'],
					'frame-src': ['blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					// `*.svelte.spec.ts` are component tests; `*.browser.spec.ts` are logic tests that
					// need real browser APIs (DOMParser, File, PDF.js).
					include: ['src/**/*.{svelte,browser}.{test,spec}.{js,ts}'],
					// One file at a time: parallel Chromium tests time out on a busy machine.
					fileParallelism: false,
					exclude: ['src/lib/server/**']
				}
			},

			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.{svelte,browser}.{test,spec}.{js,ts}'],
					// Provides IndexedDB for Dexie in Node.
					setupFiles: ['fake-indexeddb/auto']
				}
			}
		]
	}
});
