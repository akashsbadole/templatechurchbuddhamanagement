import { test, expect } from '@playwright/test';

test('animated landing page loads without errors', async ({ page }, info) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.waitForTimeout(2000);
	await expect(page.locator('canvas')).toBeVisible();
	await page.screenshot({ path: `shots/landing-${info.project.name}.png` });
	await page.getByRole('link', { name: 'Create your organisation' }).click();
	await expect(page.locator('#start')).toBeInViewport();
	expect(errors).toEqual([]);
});
