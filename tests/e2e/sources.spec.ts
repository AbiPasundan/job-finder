import { expect, test } from '@playwright/test';

test('should configure a supported source and keep it after a reload', async ({ page }) => {
	await page.goto('/sources');

	const remoteOk = page.getByRole('article', { name: 'Remote OK' });
	const toggle = remoteOk.getByRole('switch', { name: 'Collect from Remote OK' });
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	await expect(remoteOk).toContainText('Active');

	await toggle.click();
	await expect(remoteOk).toContainText('Paused');

	await remoteOk.getByLabel('Keywords').fill('svelte, typescript, svelte');
	await remoteOk.getByLabel('Max results').fill('100');
	await remoteOk.getByRole('button', { name: 'Save settings' }).click();
	await expect(page.getByText('Remote OK settings saved.')).toBeVisible();

	await page.reload();
	const reloaded = page.getByRole('article', { name: 'Remote OK' });
	await expect(reloaded.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
	await expect(reloaded.getByLabel('Keywords')).toHaveValue('svelte, typescript');
	await expect(reloaded.getByLabel('Max results')).toHaveValue('100');
});

test('should show an invalid limit without saving it', async ({ page }) => {
	await page.goto('/sources');
	const wwr = page.getByRole('article', { name: 'We Work Remotely' });
	await wwr.getByLabel('Max results').fill('0');
	await wwr.getByRole('button', { name: 'Save settings' }).click();
	await expect(wwr.getByText('Enter at least 1.')).toBeVisible();
});

test('should not present restricted sources as working integrations', async ({ page }) => {
	await page.goto('/sources');
	for (const name of ['LinkedIn', 'Glints', 'Indeed', 'Wellfound']) {
		const card = page.getByRole('article', { name });
		await expect(card).toContainText('Unavailable');
		await expect(card.getByRole('switch')).toHaveCount(0);
		await expect(card.getByRole('link', { name: `Search on ${name}` })).toHaveAttribute(
			'rel',
			'noopener noreferrer'
		);
	}
});
