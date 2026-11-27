import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ToastContainer from './ToastContainer.svelte';
import { toast, toasts } from './toast.svelte';

afterEach(() => {
	toasts.length = 0;
});

describe('ToastContainer', () => {
	it('should announce a success message', async () => {
		const screen = render(ToastContainer);

		toast.success('Profile saved.');

		await expect.element(screen.getByRole('status')).toHaveTextContent('Profile saved.');
	});

	it('should announce an error as an alert', async () => {
		const screen = render(ToastContainer);

		toast.error("We couldn't save your changes. Please try again.");

		await expect
			.element(screen.getByRole('alert'))
			.toHaveTextContent("We couldn't save your changes. Please try again.");
	});

	it('should not stack identical messages', async () => {
		const screen = render(ToastContainer);

		toast.error('Unable to connect.');
		toast.error('Unable to connect.');

		await expect.element(screen.getByRole('alert')).toBeVisible();
		expect(toasts).toHaveLength(1);
	});

	it('should remove a message when it is dismissed', async () => {
		const screen = render(ToastContainer);
		// Added directly, without the 5-second auto-dismiss timer that could race a slow click.
		toasts.push({ id: -1, variant: 'info', message: 'Collection started.' });

		await screen.getByRole('button', { name: 'Dismiss notification' }).click();

		await expect.element(screen.getByText('Collection started.')).not.toBeInTheDocument();
	});
});
