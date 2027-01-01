import { test, expect } from '@playwright/test';

test('member books an event and cancels', async ({ page, browser }, info) => {
	const slug = `book-${info.project.name}`;
	await page.goto('/');
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name', { exact: true }).fill('Book');
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByPlaceholder('Email').fill(`${slug}@x.in`);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await page.waitForURL(`**/${slug}/studio/template`);
	await page.goto(`/${slug}/members`);
	await page.getByPlaceholder('Name', { exact: true }).fill('Ravi');
	await page.getByPlaceholder('Login email (optional)').fill(`m-${slug}@x.in`);
	await page.getByPlaceholder('Temporary password').fill('longpassword1');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await page.goto(`/${slug}/events`);
	await page.getByPlaceholder('Title').fill('Aarti');
	await page.locator('[name="starts_at"]').fill('2099-01-01T18:00');
	await page.getByPlaceholder('Capacity').fill('5');
	await page.getByRole('button', { name: 'Add event' }).click();
	await expect(page.getByRole('heading', { name: /Aarti/ })).toBeVisible();

	const member = await (await browser.newContext()).newPage();
	await member.goto('/');
	const login = member.locator('form[action="?/login"]');
	await login.getByPlaceholder('web-address').fill(slug);
	await login.getByPlaceholder('Email').fill(`m-${slug}@x.in`);
	await login.getByPlaceholder('Password').fill('longpassword1');
	await login.getByRole('button', { name: 'Log in' }).click();
	await member.waitForURL(`**/${slug}/members`);
	await member.goto(`/${slug}/events`);
	await member.getByRole('button', { name: 'Book', exact: true }).click();
	await expect(member.getByAltText('Check-in pass')).toBeVisible();
	await member.getByRole('button', { name: 'Cancel booking' }).click();
	await expect(member.getByAltText('Check-in pass')).toHaveCount(0);
});
