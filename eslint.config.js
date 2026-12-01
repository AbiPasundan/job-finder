import prettier from 'eslint-config-prettier';
import path from 'node:path';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

// Feature-Sliced Design layers, lowest first (ARCHITECTURE.md §5). A layer may import only
// the layers below it, always through the slice public API that the `#<layer>/*` aliases expose.
const FSD_LAYERS = ['shared', 'entities', 'features', 'widgets', 'pages', 'app'];

/** @type {import('eslint').Linter.Config[]} */
const fsdBoundaries = FSD_LAYERS.map((layer, index) => {
	const forbidden = FSD_LAYERS.slice(index).filter((other) => other !== 'shared');

	return {
		files: [`src/lib/${layer}/**`],
		rules: {
			'no-restricted-imports': [
				'error',
				{
					patterns: [
						{
							regex: `^#(${forbidden.join('|')})(/|$)`,
							message: `FSD: "${layer}" may only import lower layers (and never a sibling slice).`
						},
						{
							regex: '^#lib/(?!assets/)',
							message: 'Import through the FSD layer aliases (#shared/*, #entities/*, ...).'
						}
					]
				}
			]
		}
	};
});

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	prettier,
	svelte.configs.prettier,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },
		rules: {
			// typescript-eslint strongly recommend that you do not use the no-undef lint rule on TypeScript projects.
			// see: https://typescript-eslint.io/troubleshooting/faqs/eslint/#i-get-errors-from-the-no-undef-rule-about-global-variables-not-being-defined-even-though-there-are-no-typescript-errors
			'no-undef': 'off'
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	...fsdBoundaries,
	{
		// Override or add rule settings here, such as:
		// 'svelte/button-has-type': 'error'
		rules: {
			// `_name` marks a value that is destructured only to leave it out of the rest object.
			'@typescript-eslint/no-unused-vars': [
				'error',
				{ varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true }
			]
		}
	}
);
