import { test, expect } from '@playwright/test';

test('no sideways scrolling on landing or app screens', async ({ page }, info) => {
	const slug = `ui-${info.project.name}`;
	const fits = async (path: string) => {
		await page.goto(path);
		expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
		await page.screenshot({ path: `shots/${info.project.name}${path.replaceAll('/', '-') || '-home'}.png` });
	};
	await fits('/');
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name', { exact: true }).fill('Layout');
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByPlaceholder('Email').fill(`${slug}@x.in`);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await page.waitForURL(`**/${slug}/studio/template`);
	for (const p of ['members', 'events', 'donations', 'reports', 'manage', 'messages', 'admin', 'team', 'studio/template', 'requests', 'halls', 'inventory', 'campaigns', 'certificates']) await fits(`/${slug}/${p}`);
});
