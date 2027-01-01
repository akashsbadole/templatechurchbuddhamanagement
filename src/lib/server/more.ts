import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { db, audit, transaction, type Ctx } from './tenant.ts';

// Entry dates are added here, so existing insert statements need no change. Older rows stay undated.
for (const table of ['donations', 'expenses']) {
	if (!db.prepare(`PRAGMA table_info(${table})`).all().some((c) => c.name === 'at')) db.exec(`ALTER TABLE ${table} ADD COLUMN at TEXT`);
	db.exec(`CREATE TRIGGER IF NOT EXISTS ${table}_at AFTER INSERT ON ${table} BEGIN UPDATE ${table} SET at=date('now') WHERE rowid=new.rowid; END`);
}
import { seal, open } from './secret.ts';
import { syncRefund } from './extra.ts';
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const money = (c: Ctx) => { if (!['owner', 'admin', 'treasurer'].includes(c.role)) throw new Error('Not allowed'); };

export const isVerified = (userId: number) => !!db.prepare('SELECT 1 FROM verified WHERE user_id=?').get(userId);
export function createVerification(userId: number): string | null {
	if (isVerified(userId) || db.prepare('SELECT 1 FROM verifications WHERE user_id=? AND expires>?').get(userId, Date.now() + 864e5 - 60000)) return null;
	const token = randomBytes(32).toString('hex');
	db.prepare('INSERT INTO verifications VALUES(?,?,?)').run(sha(token), userId, Date.now() + 864e5);
	return token;
}
export function sendVerification(userId: number) {
	if (!process.env.SMTP_URL) return;
	const token = createVerification(userId);
	if (!token) return;
	const { email } = db.prepare('SELECT email FROM users WHERE id=?').get(userId) as { email: string };
	nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: email, subject: 'Verify your email', text: `${process.env.ORIGIN}/verify?token=${token}` }).catch((e) => console.error('Mail failed', e.message));
}
export function verify(token: string) {
	transaction(() => {
		const r = db.prepare('SELECT user_id FROM verifications WHERE token=? AND expires>?').get(sha(token), Date.now()) as { user_id: number } | undefined;
		if (!r) throw new Error('Link expired');
		db.prepare('INSERT OR IGNORE INTO verified VALUES(?)').run(r.user_id);
		db.prepare('DELETE FROM verifications WHERE user_id=?').run(r.user_id);
	});
}

export function saveStripe(c: Ctx, input: unknown) {
	if (c.role !== 'owner') throw new Error('Not allowed');
	const s = z.object({ url: z.string().regex(/^https:\/\/buy\.stripe\.com\/\w+$/), secret: z.string().startsWith('whsec_').max(200) }).parse(input);
	db.prepare('INSERT OR REPLACE INTO stripe VALUES(?,?,?)').run(c.orgId, s.url, seal(s.secret));
	audit(c, 'stripe.save', {});
}
export const stripeUrl = (slug: string) => (db.prepare('SELECT s.url FROM stripe s JOIN organizations o ON o.id=s.org_id WHERE o.slug=?').get(slug) as { url: string } | undefined)?.url;
export function stripeWebhook(slug: string, raw: string, header: string, now = Date.now()): number {
	const s = db.prepare('SELECT s.org_id, s.secret FROM stripe s JOIN organizations o ON o.id=s.org_id WHERE o.slug=?').get(slug) as { org_id: number; secret: string } | undefined;
	if (!s) return 404;
	const parts = header.split(',').map((p) => p.split('='));
	const t = parts.find((p) => p[0] === 't')?.[1] ?? '';
	const expected = createHmac('sha256', open(s.secret)).update(`${t}.${raw}`).digest('hex');
	const match = parts.some(([k, v]) => k === 'v1' && v?.length === 64 && timingSafeEqual(Buffer.from(v), Buffer.from(expected)));
	if (!match || Math.abs(now / 1000 - Number(t)) > 300) return 400;
	const event = JSON.parse(raw);
	const o = event.data?.object;
	if (event.type === 'charge.refunded') {
		if (o.refunded) syncRefund(s.org_id, 'stripe', o.payment_intent);
		return 200;
	}
	if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type) || o.payment_status !== 'paid' || o.currency !== 'inr') return 200;
	transaction(() => {
		if (!db.prepare('INSERT OR IGNORE INTO payment_events VALUES(?,?)').run(s.org_id, o.id).changes) return;
		const { n } = db.prepare('SELECT COALESCE(MAX(receipt_no),0)+1 n FROM donations WHERE org_id=?').get(s.org_id) as { n: number };
		db.prepare('INSERT INTO donations(org_id,receipt_no,fund,donor,amount_minor) VALUES(?,?,?,?,?)').run(s.org_id, n, 'Online', String(o.customer_details?.email ?? 'Online donor').slice(0, 100), o.amount_total);
		if (o.payment_intent) db.prepare("INSERT INTO gateway_payments VALUES(?,?,'stripe',?)").run(s.org_id, n, o.payment_intent);
		audit({ orgId: s.org_id, userId: 0, role: 'member' }, 'donation.online', { receipt: n });
	});
	return 200;
}

export function refund(c: Ctx, input: unknown) {
	money(c);
	const r = z.object({ receipt: z.coerce.number().int(), reason: z.string().trim().min(3).max(200) }).parse(input);
	if (!db.prepare('SELECT 1 FROM donations WHERE org_id=? AND receipt_no=?').get(c.orgId, r.receipt)) throw new Error('No such receipt');
	db.prepare('INSERT INTO refunds VALUES(?,?,?)').run(c.orgId, r.receipt, r.reason);
	audit(c, 'donation.refund', r);
}
export function report(c: Ctx, from = '0000-01-01', to = '9999-12-31') {
	money(c);
	const all = <T>(sql: string) => db.prepare(sql).all(c.orgId, from, to).map((r) => ({ ...r })) as T[];
	const donations = all<{ receipt_no: number; donor: string; fund: string; amount_minor: number; refunded: number }>(`SELECT d.receipt_no,d.donor,d.fund,d.amount_minor, CASE WHEN r.receipt_no IS NULL THEN 0 ELSE COALESCE(a.amount_minor,d.amount_minor) END AS refunded FROM donations d
		LEFT JOIN refund_amounts a ON a.org_id=d.org_id AND a.receipt_no=d.receipt_no
		LEFT JOIN refunds r ON r.org_id=d.org_id AND r.receipt_no=d.receipt_no WHERE d.org_id=? AND COALESCE(d.at,'0000-01-01') BETWEEN ? AND ? ORDER BY d.receipt_no DESC`);
	const expenses = all<{ title: string; amount_minor: number; at: string | null }>("SELECT title,amount_minor,at FROM expenses WHERE org_id=? AND COALESCE(at,'0000-01-01') BETWEEN ? AND ? ORDER BY id DESC");
	const funds: Record<string, number> = {};
	for (const d of donations) funds[d.fund] = (funds[d.fund] ?? 0) + d.amount_minor - d.refunded;
	const received = Object.values(funds).reduce((a, b) => a + b, 0);
	const spent = expenses.reduce((a, e) => a + e.amount_minor, 0);
	return { donations, expenses, funds, received, spent, net: received - spent };
}
