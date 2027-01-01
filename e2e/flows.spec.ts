import { test, expect } from '@playwright/test';
import { SMTPServer } from 'smtp-server';
import { createHmac } from 'node:crypto';

let mail = '';
const smtp = new SMTPServer({ authOptional: true, disabledCommands: ['STARTTLS'], onData(stream, _s, done) {
	let raw = '';
	stream.on('data', (d) => (raw += d));
	stream.on('end', () => { mail = raw.replace(/=\r?\n/g, '').replace(/=3D/g, '='); done(); });
} });
test.beforeAll(() => new Promise<void>((ok) => { smtp.listen(2525, '127.0.0.1', () => ok()); }));
test.afterAll(() => new Promise<void>((ok) => smtp.close(() => ok())));

test('online payment, QR scan check-in and password reset', async ({ page, request }, info) => {
	const slug = `flow-${info.project.name}`, email = `${slug}@x.in`;
	await page.goto('/');
	const form = page.locator('form[action="?/signup"]');
	await form.getByPlaceholder('Name', { exact: true }).fill('Flow');
	await form.getByPlaceholder('web-address').fill(slug);
	await form.getByPlaceholder('Email').fill(email);
	await form.getByPlaceholder('Password (10+)').fill('longpassword1');
	await form.getByRole('checkbox').check();
	await form.getByRole('button', { name: 'Create' }).click();
	await page.waitForURL(`**/${slug}/studio/template`);

	await page.goto(`/${slug}/manage`);
	await page.getByPlaceholder('Webhook secret (16+)').fill('e2e-webhook-secret');
	await page.getByRole('button', { name: 'Save settings' }).click();
	const data = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: `pay_${slug}`, amount: 25000, currency: 'INR', email: 'donor@x.in' } } } });
	await expect.poll(async () => (await request.post(`/${slug}/webhook`, { data, headers: { 'content-type': 'application/json', 'x-razorpay-signature': createHmac('sha256', 'e2e-webhook-secret').update(data).digest('hex') } })).status()).toBe(200);
	await page.goto(`/${slug}/donations`);
	await expect(page.getByText('donor@x.in')).toBeVisible();

	// The owner needs a member record to book, so import one and use a second login.
	await page.goto(`/${slug}/members`);
	await page.getByPlaceholder('Name', { exact: true }).fill('Ravi');
	await page.getByPlaceholder('Login email (optional)').fill(`m-${email}`);
	await page.getByPlaceholder('Temporary password').fill('longpassword1');
	await page.getByRole('button', { name: 'Add', exact: true }).click();
	await page.goto(`/${slug}/events`);
	await page.getByPlaceholder('Title').fill('Vandana');
	await page.locator('[name="starts_at"]').fill(`${new Date().toISOString().slice(0, 10)}T18:00`);
	await page.getByPlaceholder('Capacity').fill('5');
	await page.getByRole('button', { name: 'Add event' }).click();

	const member = await (await page.context().browser()!.newContext()).newPage();
	await member.goto('/');
	const login = member.locator('form[action="?/login"]');
	await login.getByPlaceholder('web-address').fill(slug);
	await login.getByPlaceholder('Email').fill(`m-${email}`);
	await login.getByPlaceholder('Password').fill('longpassword1');
	await login.getByRole('button', { name: 'Log in' }).click();
	await member.waitForURL(`**/${slug}/members`);
	await member.goto(`/${slug}/events`);
	await member.getByRole('button', { name: 'Book', exact: true }).click();
	const qr = (await member.getByAltText('Check-in pass').getAttribute('src'))!;

	// A canvas showing the pass stands in for the camera.
	await page.evaluate(async (src) => {
		const img = new Image(); img.src = src; await img.decode();
		const c = Object.assign(document.createElement('canvas'), { width: 400, height: 400 });
		const draw = () => { c.getContext('2d')!.drawImage(img, 0, 0, 400, 400); requestAnimationFrame(draw); };
		draw();
		navigator.mediaDevices.getUserMedia = async () => c.captureStream(10);
	}, qr);
	const checked = page.waitForResponse((r) => r.url().includes('checkin'));
	await page.getByRole('button', { name: 'Scan QR with camera' }).click();
	expect((await checked).status()).toBe(200);
	await expect(page.getByRole('alert')).toHaveCount(0);

	await page.goto('/reset');
	mail = '';
	await page.getByPlaceholder('Email').fill(`m-${email}`);
	await page.getByRole('button', { name: 'Email me a reset link' }).click();
	await expect.poll(() => mail).toContain('token=');
	await page.goto(`/reset?token=${mail.match(/token=([0-9a-f]{64})/)![1]}`);
	await page.getByPlaceholder('New password').fill('brandnewpassword');
	await page.getByRole('button', { name: 'Set password' }).click();
	await expect(page.getByRole('status')).toContainText('Password changed');
});
