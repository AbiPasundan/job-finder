import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { textSnippet } from '../../test';
import DropdownMenu from './DropdownMenu.svelte';

function renderMenu(onDelete = vi.fn()) {
	const screen = render(DropdownMenu, {
		label: 'Application actions',
		items: [
			{ label: 'Edit', onselect: vi.fn() },
			{ label: 'Delete', onselect: onDelete, destructive: true }
		],
		children: textSnippet('⋯')
	});

	return { screen, trigger: screen.getByRole('button', { name: 'Application actions' }) };
}

describe('DropdownMenu', () => {
	it('should stay closed until the trigger is pressed', async () => {
		const { screen, trigger } = renderMenu();

		await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
		await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
	});

	it('should run the selected action and close', async () => {
		const onDelete = vi.fn();
		const { screen, trigger } = renderMenu(onDelete);

		await trigger.click();
		await screen.getByRole('menuitem', { name: 'Delete' }).click();

		expect(onDelete).toHaveBeenCalledOnce();
		await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
	});

	it('should move focus with the arrow keys and close on Escape', async () => {
		const { screen, trigger } = renderMenu();

		await trigger.click();
		await expect.element(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus();

		await userEvent.keyboard('{Escape}');
		await expect.element(screen.getByRole('menu')).not.toBeInTheDocument();
		await expect.element(trigger).toHaveFocus();
	});
});
