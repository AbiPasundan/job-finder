import { expect, test, type Page } from '@playwright/test';

/** Runs `operation` against the app's IndexedDB database, opened at its current version. */
function withDatabase<R>(page: Page, operation: 'tables' | 'write' | 'read'): Promise<R> {
	return page.evaluate(
		(op) =>
			new Promise<R>((resolve, reject) => {
				const request = indexedDB.open('JobFinderDB');
				request.onerror = () => reject(request.error);
				request.onsuccess = () => {
					const database = request.result;
					if (op === 'tables') {
						resolve([...database.objectStoreNames].sort() as R);
						database.close();
						return;
					}
					const store = database
						.transaction('jobPreferences', op === 'write' ? 'readwrite' : 'readonly')
						.objectStore('jobPreferences');
					const action =
						op === 'write' ? store.put({ id: 'e2e-check', value: 42 }) : store.get('e2e-check');
					action.onsuccess = () => {
						resolve(action.result as R);
						database.close();
					};
					action.onerror = () => reject(action.error);
				};
			}),
		operation
	);
}

test('should create the database at startup and keep data after a reload', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();

	await expect.poll(() => withDatabase<string[]>(page, 'tables')).toContain('jobs');
	expect(await withDatabase<string[]>(page, 'tables')).toHaveLength(10);

	await withDatabase(page, 'write');
	await page.reload();

	expect(await withDatabase(page, 'read')).toEqual({ id: 'e2e-check', value: 42 });
});
