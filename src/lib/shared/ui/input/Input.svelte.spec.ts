import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Input from './Input.svelte';

describe('Input', () => {
	it('should be reachable through its label', async () => {
		const screen = render(Input, { label: 'Full name', value: 'Dana Example' });

		await expect.element(screen.getByLabelText('Full name')).toHaveValue('Dana Example');
	});

	it('should mark the input invalid and describe it with the error message', async () => {
		const screen = render(Input, { label: 'Email', error: 'Enter a valid email address.' });
		const input = screen.getByLabelText('Email');

		await expect.element(input).toHaveAttribute('aria-invalid', 'true');
		await expect.element(input).toHaveAccessibleDescription('Enter a valid email address.');
	});

	it('should describe the input with the hint when there is no error', async () => {
		const screen = render(Input, { label: 'Email', hint: 'Used for nothing but display.' });

		await expect
			.element(screen.getByLabelText('Email'))
			.toHaveAccessibleDescription('Used for nothing but display.');
	});
});
