import { test, expect, beforeAll } from 'vitest';
import { createHmac } from 'node:crypto';
let t: typeof import('../src/lib/server/tenant.ts');
let m: typeof import('../src/lib/server/more.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); m = await import('../src/lib/server/more.ts'); });

test('stripe, refunds, report and verification', () => {
	const userId = t.userFor(t.signup({ name: 'Org', slug: 'org', type: 'vihar', email: 'o@x.in', password: 'longpassword1' }))!;
	const c = t.authorize(userId, 'org', ['owner'])!;
	m.saveStripe(c, { url: 'https://buy.stripe.com/abc', secret: 'whsec_test' });
	const raw = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid', currency: 'inr', amount_total: 5000 } } });
	const at = Math.floor(Date.now() / 1000);
	const header = `t=${at},v1=${createHmac('sha256', 'whsec_test').update(`${at}.${raw}`).digest('hex')}`;
	expect(m.stripeWebhook('org', raw, 'bad')).toBe(400);
	expect(m.stripeWebhook('org', raw, header, Date.now() + 600_000)).toBe(400);
	m.stripeWebhook('org', raw, header);
	m.stripeWebhook('org', raw, header);
	expect(m.report(c).received).toBe(5000);
	m.refund(c, { receipt: 1, reason: 'duplicate' });
	expect(() => m.refund(c, { receipt: 1, reason: 'again' })).toThrow();
	expect(m.report(c).received).toBe(0);
	const token = m.createVerification(userId)!;
	m.verify(token);
	expect(m.isVerified(userId)).toBe(true);
	expect(() => m.verify(token)).toThrow();
});
