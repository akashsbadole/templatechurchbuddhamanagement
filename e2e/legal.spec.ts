import { test, expect } from '@playwright/test';

test('trackers load only after consent, and legal pages exist', async ({ page }) => {
	const tracked: string[] = [];
	await page.route(/googletagmanager|facebook/, (r) => { tracked.push(r.request().url()); return r.abort(); });
	await page.goto('/', { waitUntil: 'networkidle' });
	await expect(page.getByRole('dialog', { name: 'Cookie choice' })).toBeVisible();
	expect(tracked).toEqual([]);
	await page.getByRole('button', { name: 'Reject' }).click();
	await page.reload({ waitUntil: 'networkidle' });
	expect(tracked).toEqual([]);
	await page.getByRole('button', { name: 'Cookie settings' }).click();
	await page.getByRole('button', { name: 'Accept' }).click();
	await expect.poll(() => tracked.length).toBe(2);
	for (const [path, heading] of [['/privacy', 'Privacy Policy'], ['/terms', 'Terms and Conditions']]) {
		await page.goto(path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
	}
	tracked.length = 0;
	await page.goto('/reset', { waitUntil: 'networkidle' });
	expect(tracked).toEqual([]);
});
