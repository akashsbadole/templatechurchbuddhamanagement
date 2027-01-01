import { test, expect } from '@playwright/test';

test('installable app with an offline notice', async ({ page, context }) => {
	await page.goto('/');
	const manifest = await (await page.request.get('/manifest.webmanifest')).json();
	expect(manifest.icons).toHaveLength(2);
	for (const icon of manifest.icons) expect((await page.request.get(icon.src)).ok()).toBe(true);
	await page.evaluate(async () => { await navigator.serviceWorker.ready; });
	await page.reload();
	await context.setOffline(true);
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible();
});
