import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { textSnippet } from '../../test';
import Dialog from './Dialog.svelte';

describe('Dialog', () => {
	it('should show its title and content when open', async () => {
		const screen = render(Dialog, {
			open: true,
			title: 'Delete application',
			description: 'This cannot be undone.',
			children: textSnippet('Dialog body')
		});
		const dialog = screen.getByRole('dialog', { name: 'Delete application' });

		await expect.element(dialog).toBeVisible();
		await expect.element(dialog).toHaveAccessibleDescription('This cannot be undone.');
		await expect.element(screen.getByText('Dialog body')).toBeVisible();
	});

	it('should render nothing visible when closed', async () => {
		const screen = render(Dialog, {
			open: false,
			title: 'Delete application',
			children: textSnippet('Dialog body')
		});

		await expect.element(screen.getByText('Dialog body')).not.toBeInTheDocument();
	});

	it('should close and notify when the close button is pressed', async () => {
		const onclose = vi.fn();
		const screen = render(Dialog, {
			open: true,
			title: 'Delete application',
			onclose,
			children: textSnippet('Dialog body')
		});

		await screen.getByRole('button', { name: 'Close dialog' }).click();

		await expect.element(screen.getByText('Dialog body')).not.toBeInTheDocument();
		expect(onclose).toHaveBeenCalledOnce();
	});
});
