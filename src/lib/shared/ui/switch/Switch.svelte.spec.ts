import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Switch from './Switch.svelte';

describe('Switch', () => {
	it('should toggle its state and report the new value', async () => {
		const onchange = vi.fn();
		const screen = render(Switch, { label: 'Enable source', checked: false, onchange });
		const control = screen.getByRole('switch', { name: 'Enable source' });

		await control.click();

		await expect.element(control).toHaveAttribute('aria-checked', 'true');
		expect(onchange).toHaveBeenCalledWith(true);
	});

	it('should not toggle when disabled', async () => {
		const screen = render(Switch, { label: 'Enable source', checked: false, disabled: true });

		await expect.element(screen.getByRole('switch', { name: 'Enable source' })).toBeDisabled();
	});
});
