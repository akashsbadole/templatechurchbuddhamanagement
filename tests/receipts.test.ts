import { test, expect, beforeAll } from 'vitest';
import { createHmac } from 'node:crypto';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; process.env.DATA_KEY = 'k'; t = await import('../src/lib/server/tenant.ts'); });

test('gateway refund runs once and is undone when rejected; phones are sealed', async () => {
	const x = await import('../src/lib/server/extra.ts');
	const r = await import('../src/lib/server/receipts.ts');
	const m = await import('../src/lib/server/members.ts');
	const c = t.authorize(t.userFor(t.signup({ name: 'Org', slug: 'org', type: 'temple', email: 'o@x.in', password: 'longpassword1' })), 'org', ['owner'])!;
	x.saveSettings(c, { video: '', pay_url: '', webhook_secret: 'a-long-test-secret' });
	const raw = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', amount: 5000, currency: 'INR' } } } });
	x.razorpayWebhook('org', raw, createHmac('sha256', 'a-long-test-secret').update(raw).digest('hex'));
	const input = { receipt: 1, reason: 'duplicate' };
	await expect(r.refund(c, input)).rejects.toThrow('keys');
	r.saveKeys(c, { provider: 'razorpay', key_id: 'rzp_test', secret: 'secret-secret' });
	await expect(r.refund(c, input, async () => new Response('', { status: 400 }))).rejects.toThrow('rejected');
	let calls = 0;
	const ok = async () => { calls++; return new Response('{}'); };
	await r.refund(c, input, ok);
	await expect(r.refund(c, input, ok)).rejects.toThrow();
	expect(calls).toBe(1);
	m.addMember(c, { name: 'A', visibility: 'hidden', phone: '+919000000001' });
	expect(String(t.db.prepare('SELECT phone FROM members').get()!.phone)).toMatch(/^enc:/);
});

test('a full refund made in the dashboard is synced, a partial one is not', async () => {
	const x = await import('../src/lib/server/extra.ts');
	const sign = (raw: string) => createHmac('sha256', 'another-test-secret').update(raw).digest('hex');
	const c = t.authorize(t.userFor(t.signup({ name: 'Two', slug: 'two', type: 'church', email: 'two@x.in', password: 'longpassword1' })), 'two', ['owner'])!;
	x.saveSettings(c, { video: '', pay_url: '', webhook_secret: 'another-test-secret' });
	const send = (event: string, entity: object) => { const raw = JSON.stringify({ event, payload: { payment: { entity } } }); x.razorpayWebhook('two', raw, sign(raw)); };
	const refunds = () => t.db.prepare('SELECT COUNT(*) n FROM refunds WHERE org_id=?').get(c.orgId)!.n;
	send('payment.captured', { id: 'pay_2', amount: 5000, currency: 'INR' });
	send('refund.processed', { id: 'pay_2', amount: 5000, amount_refunded: 100 });
	expect(refunds()).toBe(0);
	send('refund.processed', { id: 'pay_2', amount: 5000, amount_refunded: 5000 });
	expect(refunds()).toBe(1);
});

test('partial refund reduces the report; CSV keeps line breaks inside quotes', async () => {
	const r = await import('../src/lib/server/receipts.ts');
	const { report } = await import('../src/lib/server/more.ts');
	const { parseCsv } = await import('../src/lib/server/features.ts');
	const c = t.authorize(t.userFor(t.signup({ name: 'Three', slug: 'three', type: 'vihar', email: '3@x.in', password: 'longpassword1' })), 'three', ['owner'])!;
	t.donate(c, { donor: 'A', fund: 'Dana', amount: 100 });
	await expect(r.refund(c, { receipt: 1, reason: 'too much', amount: '101' })).rejects.toThrow();
	await r.refund(c, { receipt: 1, reason: 'part', amount: '40' });
	expect(report(c).received).toBe(6000);
	expect(parseCsv('"Patil, A","line one\nline two",hidden\r\nB,,staff_only')).toEqual([['Patil, A', 'line one\nline two', 'hidden'], ['B', '', 'staff_only']]);
});
