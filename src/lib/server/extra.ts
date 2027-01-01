import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { db, audit, hash, transaction, type Ctx, type Role } from './tenant.ts';

import { seal, open } from './secret.ts';
const need = (c: Ctx, ...roles: Role[]) => { if (!roles.includes(c.role)) throw new Error('Not allowed'); };
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

export function editMember(c: Ctx, input: unknown) {
	need(c, 'owner', 'admin', 'staff');
	const m = z.object({ id: z.coerce.number(), name: z.string().trim().min(1).max(100), status: z.enum(['active', 'inactive', 'deceased']), tags: z.string().max(200) }).parse(input);
	if (c.role === 'staff' && db.prepare("SELECT 1 FROM members WHERE org_id=? AND id=? AND visibility='hidden'").get(c.orgId, m.id)) throw new Error('Not allowed');
	const tags = m.tags.split(',').map((t) => t.trim()).filter(Boolean);
	db.prepare('UPDATE members SET name=?, status=?, tags=? WHERE org_id=? AND id=?').run(m.name, m.status, JSON.stringify(tags), c.orgId, m.id);
	audit(c, 'member.edit', { id: m.id });
}
export function cancelBooking(c: Ctx, token: string) {
	const { changes } = db.prepare('DELETE FROM bookings WHERE org_id=? AND qr_token=? AND checked_in_at IS NULL AND member_id IN (SELECT id FROM members WHERE org_id=? AND user_id=?)').run(c.orgId, token, c.orgId, c.userId);
	if (!changes) throw new Error('Booking not found');
	audit(c, 'booking.cancel', {});
}
export function addExpense(c: Ctx, input: unknown) {
	need(c, 'owner', 'admin', 'treasurer');
	const e = z.object({ title: z.string().trim().min(1).max(150), amount: z.coerce.number().positive().max(10_000_000).multipleOf(0.01) }).parse(input);
	db.prepare('INSERT INTO expenses(org_id,title,amount_minor) VALUES(?,?,?)').run(c.orgId, e.title, Math.round(e.amount * 100));
	audit(c, 'expense.create', {});
}
export function announce(c: Ctx, body: string) {
	need(c, 'owner', 'admin', 'staff');
	db.prepare('INSERT INTO posts(org_id,body) VALUES(?,?)').run(c.orgId, z.string().trim().min(1).max(500).parse(body));
	audit(c, 'post.create', {});
}
export function deletePost(c: Ctx, id: number) {
	need(c, 'owner', 'admin', 'staff');
	db.prepare('DELETE FROM posts WHERE org_id=? AND id=?').run(c.orgId, id);
	audit(c, 'post.delete', { id });
}
const Settings = z.object({
	video: z.union([z.literal(''), z.string().regex(/^[\w-]{11}$/)]).default(''),
	pay_url: z.union([z.literal(''), z.string().regex(/^https:\/\/(rzp\.io|pages\.razorpay\.com)\/[\w\-/]+$/)]),
	webhook_secret: z.string().max(100).refine((s) => !s || s.length >= 16)
});
export function saveSettings(c: Ctx, input: unknown) {
	need(c, 'owner');
	const s = Settings.parse(input);
	// A blank secret keeps the stored one.
	db.prepare('INSERT INTO settings VALUES(?,?,?,?) ON CONFLICT(org_id) DO UPDATE SET pay_url=excluded.pay_url, webhook_secret=COALESCE(excluded.webhook_secret,webhook_secret)').run(c.orgId, s.video, s.pay_url, seal(s.webhook_secret) || null);
	audit(c, 'settings.save', {});
}
export function publicInfo(slug: string) {
	const org = db.prepare('SELECT o.id, s.video, s.pay_url FROM organizations o LEFT JOIN settings s ON s.org_id=o.id WHERE o.slug=?').get(slug) as { id: number; video: string | null; pay_url: string | null };
	return { video: org.video, payUrl: org.pay_url, posts: db.prepare('SELECT id, body FROM posts WHERE org_id=? ORDER BY id DESC LIMIT 10').all(org.id).map((p) => ({ id: Number(p.id), body: String(p.body) })) };
}

export const syncRefund = (orgId: number, provider: string, ref: string) => {
	db.prepare('DELETE FROM refund_amounts WHERE org_id=? AND receipt_no IN (SELECT receipt_no FROM gateway_payments WHERE org_id=? AND provider=? AND ref=?)').run(orgId, orgId, provider, ref);
	db.prepare("INSERT OR IGNORE INTO refunds SELECT org_id, receipt_no, 'Refunded in gateway' FROM gateway_payments WHERE org_id=? AND provider=? AND ref=?").run(orgId, provider, ref);
};

export function razorpayWebhook(slug: string, raw: string, signature: string): number {
	const s = db.prepare('SELECT o.id, s.webhook_secret secret FROM organizations o JOIN settings s ON s.org_id=o.id WHERE o.slug=?').get(slug) as { id: number; secret: string | null } | undefined;
	if (!s?.secret) return 404;
	const expected = Buffer.from(createHmac('sha256', open(s.secret)).update(raw).digest('hex'));
	if (expected.length !== Buffer.from(signature).length || !timingSafeEqual(expected, Buffer.from(signature))) return 400;
	const body = JSON.parse(raw);
	if (body.event === 'refund.processed') {
		const pay = body.payload.payment.entity;
		if (pay.amount_refunded >= pay.amount) syncRefund(s.id, 'razorpay', pay.id);
		return 200;
	}
	if (body.event !== 'payment.captured') return 200;
	const p = body.payload.payment.entity;
	if (p.currency !== 'INR') return 200;
	transaction(() => {
		if (!db.prepare('INSERT OR IGNORE INTO payment_events VALUES(?,?)').run(s.id, p.id).changes) return;
		const { n } = db.prepare('SELECT COALESCE(MAX(receipt_no),0)+1 n FROM donations WHERE org_id=?').get(s.id) as { n: number };
		db.prepare('INSERT INTO donations(org_id,receipt_no,fund,donor,amount_minor) VALUES(?,?,?,?,?)').run(s.id, n, 'Online', String(p.email ?? p.contact ?? 'Online donor').slice(0, 100), p.amount);
		db.prepare("INSERT INTO gateway_payments VALUES(?,?,'razorpay',?)").run(s.id, n, p.id);
		audit({ orgId: s.id, userId: 0, role: 'member' }, 'donation.online', { receipt: n });
	});
	return 200;
}

export function createReset(email: string): string | null {
	const u = db.prepare('SELECT id FROM users WHERE email=?').get(email.trim().toLowerCase()) as { id: number } | undefined;
	if (!u || db.prepare('SELECT 1 FROM resets WHERE user_id=? AND expires>?').get(u.id, Date.now() + 29 * 60000)) return null; // one mail a minute
	const token = randomBytes(32).toString('hex');
	db.prepare('INSERT INTO resets VALUES(?,?,?)').run(sha(token), u.id, Date.now() + 30 * 60000);
	return token;
}
export function useReset(token: string, password: string) {
	z.string().min(10).max(100).parse(password);
	transaction(() => {
		const r = db.prepare('SELECT user_id FROM resets WHERE token=? AND expires>?').get(sha(token), Date.now()) as { user_id: number } | undefined;
		if (!r) throw new Error('This link has expired');
		db.prepare('UPDATE users SET hash=? WHERE id=?').run(hash(password), r.user_id);
		db.prepare('DELETE FROM sessions WHERE user_id=?').run(r.user_id);
		db.prepare('DELETE FROM resets WHERE user_id=?').run(r.user_id);
	});
}
