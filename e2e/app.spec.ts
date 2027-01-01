import { test, expect } from '@playwright/test';

test('vihar: landing, signup, member, donation, studio publish, access control', async ({ page, browser }, info) => {
	const slug = `vihar-${info.project.name}`;
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('Buddha Vihar');
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name').fill('Test Vihar');
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByLabel('Type').selectOption('vihar');
	await form.getByPlaceholder('Email').fill(`${slug}@x.in`);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await expect(page).toHaveURL(`/${slug}/studio/template`);

	await page.getByRole('button', { name: 'Bodhi' }).click();
	await expect(page.getByText('Welcome to our Buddha Vihar')).toBeVisible();
	await page.getByRole('button', { name: 'Publish' }).click();
	await expect(page.getByRole('status')).toHaveText('Published');

	await page.goto(`/${slug}/members`);
	await page.getByPlaceholder('Name', { exact: true }).fill('Asha');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await expect(page.getByRole('listitem').filter({ hasText: 'Asha' })).toBeVisible();

	await page.goto(`/${slug}/donations`);
	await page.getByPlaceholder('Donor').fill('Asha');
	await page.getByPlaceholder('Amount').fill('501');
	await page.getByRole('button', { name: 'Record' }).click();
	await expect(page.getByRole('link', { name: 'Receipt 1' })).toBeVisible();

	const visitor = await (await browser.newContext()).newPage();
	await visitor.goto(`/${slug}`);
	await expect(visitor.getByText('Vandana and Dhamma Programmes')).toBeVisible();
	expect((await visitor.goto(`/${slug}/donations`))!.status()).toBe(403);
	expect(errors).toEqual([]);
});
