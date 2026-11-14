import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { textSnippet } from '../../test';
import Button from './Button.svelte';

describe('Button', () => {
	it('should call onclick when clicked', async () => {
		const onclick = vi.fn();
		const screen = render(Button, { onclick, children: textSnippet('Save') });

		await screen.getByRole('button', { name: 'Save' }).click();

		expect(onclick).toHaveBeenCalledOnce();
	});

	it('should not be clickable when disabled', async () => {
		const screen = render(Button, { disabled: true, children: textSnippet('Save') });

		await expect.element(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
	});

	it('should be disabled and marked busy while loading', async () => {
		const screen = render(Button, { loading: true, children: textSnippet('Save') });
		const button = screen.getByRole('button', { name: 'Save' });

		await expect.element(button).toBeDisabled();
		await expect.element(button).toHaveAttribute('aria-busy', 'true');
	});

	it('should render a link when href is provided', async () => {
		const screen = render(Button, { href: '/cv', children: textSnippet('Open CV') });

		await expect
			.element(screen.getByRole('link', { name: 'Open CV' }))
			.toHaveAttribute('href', '/cv');
	});
});
