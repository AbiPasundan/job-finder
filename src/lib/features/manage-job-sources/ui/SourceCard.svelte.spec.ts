import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { jobSourceRepository, type JobSource } from '#entities/job-source';
import { db } from '#shared/lib/database';
import SourceCard from './SourceCard.svelte';

async function greenhouse(): Promise<JobSource> {
	return (await jobSourceRepository.ensureDefaults()).find(
		(source) => source.slug === 'greenhouse'
	)!;
}

beforeEach(async () => {
	await db.delete();
	await db.open();
});
afterEach(() => vi.restoreAllMocks());

describe('SourceCard company list', () => {
	it('should add a verified company and show board errors next to the field', async () => {
		vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
			String(input).includes('/boards/gitlab/')
				? new Response('{"jobs":[]}')
				: new Response('', { status: 404 })
		);
		const onchange = vi.fn();
		const screen = render(SourceCard, { source: await greenhouse(), onchange });

		await expect
			.element(screen.getByText('Add a company to collect its jobs from Greenhouse.'))
			.toBeVisible();
		await screen.getByLabelText('Board name').fill('nope');
		await screen.getByLabelText('Company name').fill('Nope');
		await screen.getByRole('button', { name: 'Add company' }).click();
		await expect
			.element(screen.getByLabelText('Board name'))
			.toHaveAccessibleDescription('Greenhouse has no public job board named "nope".');
		expect(onchange).not.toHaveBeenCalled();

		await screen.getByLabelText('Board name').fill('gitlab');
		await screen.getByLabelText('Company name').fill('GitLab');
		await screen.getByRole('button', { name: 'Add company' }).click();
		await vi.waitFor(() =>
			expect(onchange).toHaveBeenCalledWith(
				expect.objectContaining({
					configuration: expect.objectContaining({
						companies: [{ token: 'gitlab', name: 'GitLab' }]
					})
				})
			)
		);
	});

	it('should remove a company', async () => {
		const source = await greenhouse();
		const withCompany = await jobSourceRepository.update(source.id, {
			configuration: { ...source.configuration, companies: [{ token: 'gitlab', name: 'GitLab' }] }
		});
		const onchange = vi.fn();
		const screen = render(SourceCard, { source: withCompany, onchange });

		await screen.getByRole('button', { name: 'Remove GitLab' }).click();
		await vi.waitFor(() =>
			expect(onchange).toHaveBeenCalledWith(
				expect.objectContaining({ configuration: expect.objectContaining({ companies: [] }) })
			)
		);
	});
});
