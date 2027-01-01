import { test, expect } from '@playwright/test';

test('access control, headers, CSRF, XSS and logout', async ({ page, request }, info) => {
	const slug = `sec-${info.project.name}`;
	await page.goto('/');
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name', { exact: true }).fill('<img src=x onerror=alert(1)>');
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByPlaceholder('Email').fill(`${slug}@x.in`);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await page.waitForURL(`**/${slug}/studio/template`);

	for (const path of ['members', 'members/csv', 'donations', 'donations/1', 'events', 'team', 'manage', 'messages', 'reports', 'admin', 'export/contacts', 'studio/template']) {
		expect((await request.get(`/${slug}/${path}`)).status(), path).toBe(403);
	}
	const home = await request.get(`/${slug}`);
	expect(home.headers()['x-frame-options']).toBe('DENY');
	expect(home.headers()['content-security-policy']).toContain("default-src 'self'");
	const forged = await page.request.post(`/${slug}/manage?/post`, { headers: { origin: 'https://evil.test' }, form: { body: 'hacked' } });
	expect(forged.status()).toBe(403);

	await page.goto(`/${slug}`);
	await expect(page.locator('img[src="x"]')).toHaveCount(0);
	await page.goto(`/${slug}/members`);
	await page.getByRole('button', { name: 'Log out' }).click();
	await page.waitForURL('**/');
	expect((await page.goto(`/${slug}/members`))!.status()).toBe(403);
});
