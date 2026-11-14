import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Select from './Select.svelte';

const options = [
	{ value: 'REMOTE', label: 'Remote' },
	{ value: 'HYBRID', label: 'Hybrid' }
];

describe('Select', () => {
	it('should show the option matching the current value', async () => {
		const screen = render(Select, { label: 'Work mode', value: 'HYBRID', options });

		await expect.element(screen.getByLabelText('Work mode')).toHaveValue('HYBRID');
	});

	it('should change the value when another option is selected', async () => {
		const screen = render(Select, { label: 'Work mode', value: 'HYBRID', options });
		const select = screen.getByLabelText('Work mode');

		await select.selectOptions('Remote');

		await expect.element(select).toHaveValue('REMOTE');
	});
});
