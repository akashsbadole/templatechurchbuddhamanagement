import { test, expect, type Page } from '@playwright/test';

const caption = async (page: Page, text: string) => {
	await page.evaluate((t) => {
		const el = document.createElement('div');
		el.textContent = t;
		el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;background:#1c1b3a;color:#fff;padding:12px 24px;border-radius:99px;font:600 20px system-ui;border:2px solid #e8a33d;white-space:nowrap';
		document.body.append(el);
	}, text);
	await page.waitForTimeout(1800);
};

const tours = [
	{ type: 'vihar', preset: 'Bodhi', name: 'Demo Buddha Vihar', hero: 'Welcome to our Buddha Vihar', giving: 'Dana', event: 'Sunday Vandana' },
	{ type: 'temple', preset: 'Saffron', name: 'Demo Temple', hero: 'Welcome, devotees', giving: 'donations', event: 'Evening Aarti' },
	{ type: 'church', preset: 'Chapel', name: 'Demo Church', hero: 'Welcome to our church', giving: 'giving', event: 'Sunday Service' }
];

for (const tour of tours) test(`${tour.type} tour`, async ({ page }) => {
	const slug = `demo-${tour.type}`;
	await page.goto('/');
	await caption(page, 'One app for temples, churches and Buddha Vihars');
	await page.mouse.wheel(0, 600);
	await page.waitForTimeout(1500);
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name', { exact: true }).fill(tour.name);
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByLabel('Type').selectOption(tour.type);
	await form.getByPlaceholder('Email').fill(`${tour.type}@example.com`);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await page.waitForURL('**/studio/template');
	await page.getByRole('button', { name: tour.preset }).click();
	await caption(page, 'Design your public page with a live preview');
	await page.getByRole('button', { name: 'Publish' }).click();
	await expect(page.getByRole('status')).toHaveText('Published');

	await page.goto(`/${slug}/members`);
	await page.getByPlaceholder('Name', { exact: true }).fill('Sample Member');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await caption(page, 'Keep a private directory');

	await page.goto(`/${slug}/donations`);
	await page.getByPlaceholder('Donor').fill('Sample Donor');
	await page.getByPlaceholder('Amount').fill('1100');
	await page.getByRole('button', { name: 'Record' }).click();
	await caption(page, `Record ${tour.giving} with numbered receipts`);

	await page.goto(`/${slug}/events`);
	await page.getByPlaceholder('Title').fill(tour.event);
	await page.locator('[name="starts_at"]').fill('2027-01-03T09:00');
	await page.getByPlaceholder('Capacity').fill('100');
	await page.getByRole('button', { name: 'Add event' }).click();
	await caption(page, 'Plan programmes and take bookings');

	await page.goto(`/${slug}/reports`);
	await caption(page, 'See what was received and spent');

	await page.goto(`/${slug}/certificates`);
	await page.getByPlaceholder('Receipt no.').fill('1');
	await page.getByPlaceholder('Donor PAN').fill('ABCDE1234F');
	await page.getByPlaceholder('Donor address').fill('Sample address, Nagpur');
	await page.getByRole('button', { name: 'Save donor PAN' }).click();
	await caption(page, 'Keep donor PAN encrypted and share 80G certificates');

	await page.goto(`/${slug}`);
	await expect(page.getByText(tour.hero)).toBeVisible();
	await caption(page, 'Your own public page');
});
