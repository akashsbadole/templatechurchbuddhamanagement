import { test, expect, beforeAll } from 'vitest';
import { createHmac } from 'node:crypto';
let t: typeof import('../src/lib/server/tenant.ts');
let x: typeof import('../src/lib/server/extra.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); x = await import('../src/lib/server/extra.ts'); });

test('webhook is signed and idempotent; reset link works once', () => {
	const session = t.signup({ name: 'Org', slug: 'org', type: 'temple', email: 'o@x.in', password: 'longpassword1' });
	const c = t.authorize(t.userFor(session), 'org', ['owner'])!;
	x.saveSettings(c, { video: '', pay_url: '', webhook_secret: 'a-long-test-secret' });
	const raw = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', amount: 5000, currency: 'INR' } } } });
	const sig = createHmac('sha256', 'a-long-test-secret').update(raw).digest('hex');
	expect(x.razorpayWebhook('org', raw, 'bad')).toBe(400);
	x.razorpayWebhook('org', raw, sig);
	x.razorpayWebhook('org', raw, sig);
	expect(t.db.prepare('SELECT COUNT(*) n FROM donations').get()!.n).toBe(1);
	expect(() => x.saveSettings(c, { video: '"><script>', pay_url: '', webhook_secret: '' })).toThrow();

	const token = x.createReset('o@x.in')!;
	x.useReset(token, 'anotherpassword');
	expect(() => x.useReset(token, 'anotherpassword')).toThrow();
	expect(t.userFor(session)).toBeUndefined();
});
