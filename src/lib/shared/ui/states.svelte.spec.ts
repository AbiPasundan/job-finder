import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { textSnippet } from '../test';
import EmptyState from './empty-state/EmptyState.svelte';
import ErrorState from './error-state/ErrorState.svelte';
import LoadMore from './load-more/LoadMore.svelte';
import LoadingState from './loading-state/LoadingState.svelte';

describe('EmptyState', () => {
	it('should render its title, description and action', async () => {
		const screen = render(EmptyState, {
			title: 'No saved jobs',
			description: 'Save interesting jobs to find them here again.',
			action: textSnippet('Discover jobs')
		});

		await expect.element(screen.getByRole('heading', { name: 'No saved jobs' })).toBeVisible();
		await expect
			.element(screen.getByText('Save interesting jobs to find them here again.'))
			.toBeVisible();
		await expect.element(screen.getByText('Discover jobs')).toBeVisible();
	});
});

describe('LoadingState', () => {
	it('should expose the loading label as a status', async () => {
		const screen = render(LoadingState, { label: 'Loading jobs…' });

		await expect.element(screen.getByRole('status')).toHaveTextContent('Loading jobs…');
	});
});

describe('ErrorState', () => {
	it('should show the message as an alert and retry on request', async () => {
		const onretry = vi.fn();
		const screen = render(ErrorState, { message: 'Unable to load jobs.', onretry });

		await expect.element(screen.getByRole('alert')).toHaveTextContent('Unable to load jobs.');
		await screen.getByRole('button', { name: 'Try again' }).click();

		expect(onretry).toHaveBeenCalledOnce();
	});

	it('should not offer a retry when the error is not recoverable', async () => {
		const screen = render(ErrorState, { message: 'Unable to load jobs.' });

		await expect.element(screen.getByRole('button')).not.toBeInTheDocument();
	});
});

describe('LoadMore', () => {
	it('should load more when there are hidden results', async () => {
		const onloadmore = vi.fn();
		const screen = render(LoadMore, { shown: 20, total: 86, noun: 'jobs', onloadmore });

		await expect.element(screen.getByText('Showing 20 of 86 jobs')).toBeVisible();
		await screen.getByRole('button', { name: 'Load more' }).click();

		expect(onloadmore).toHaveBeenCalledOnce();
	});

	it('should hide the button when everything is shown', async () => {
		const screen = render(LoadMore, { shown: 86, total: 86, noun: 'jobs', onloadmore: vi.fn() });

		await expect.element(screen.getByRole('button')).not.toBeInTheDocument();
	});
});
