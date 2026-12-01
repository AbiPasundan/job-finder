import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Tabs from './Tabs.svelte';

const tabs = [
	{ id: 'profile', label: 'Profile' },
	{ id: 'documents', label: 'Documents', count: 2 }
];

const panel = createRawSnippet<[string]>((value) => ({
	render: () => '<p></p>',
	setup: (node) => {
		$effect(() => {
			node.textContent = `Panel: ${value()}`;
		});
	}
}));

describe('Tabs', () => {
	it('should render the panel of the active tab', async () => {
		const screen = render(Tabs, { label: 'CV sections', tabs, value: 'profile', children: panel });

		await expect
			.element(screen.getByRole('tab', { name: 'Profile' }))
			.toHaveAttribute('aria-selected', 'true');
		await expect.element(screen.getByRole('tabpanel')).toHaveTextContent('Panel: profile');
	});

	it('should switch the panel when another tab is clicked', async () => {
		const screen = render(Tabs, { label: 'CV sections', tabs, value: 'profile', children: panel });

		await screen.getByRole('tab', { name: 'Documents' }).click();

		await expect.element(screen.getByRole('tabpanel')).toHaveTextContent('Panel: documents');
	});

	it('should move the selection with the arrow keys', async () => {
		const screen = render(Tabs, { label: 'CV sections', tabs, value: 'profile', children: panel });

		await screen.getByRole('tab', { name: 'Profile' }).click();
		await userEvent.keyboard('{ArrowRight}');

		const documents = screen.getByRole('tab', { name: 'Documents' });
		await expect.element(documents).toHaveAttribute('aria-selected', 'true');
		await expect.element(documents).toHaveFocus();
	});
});
