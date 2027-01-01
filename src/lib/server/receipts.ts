import nodemailer from 'nodemailer';
import { z } from 'zod';
import { db, audit, type Ctx } from './tenant.ts';
import { seal, open } from './secret.ts';
import { donations } from './features.ts';

const Keys = z.object({ provider: z.enum(['razorpay', 'stripe']), key_id: z.string().max(100).default(''), secret: z.string().min(10).max(200) });
export function saveKeys(c: Ctx, input: unknown) {
	if (c.role !== 'owner') throw new Error('Not allowed');
	const k = Keys.parse(input);
	db.prepare('INSERT OR REPLACE INTO gateway_keys VALUES(?,?,?,?)').run(c.orgId, k.provider, k.key_id, seal(k.secret));
	audit(c, 'keys.save', { provider: k.provider });
}
export function saveNote(c: Ctx, note: string) {
	if (c.role !== 'owner') throw new Error('Not allowed');
	db.prepare('INSERT OR REPLACE INTO receipt_notes VALUES(?,?)').run(c.orgId, z.string().max(600).parse(note));
	audit(c, 'receipt.note', {});
}
export const note = (orgId: number) => (db.prepare('SELECT note FROM receipt_notes WHERE org_id=?').get(orgId) as { note: string } | undefined)?.note ?? '';

/** Returns money through the gateway for online payments; cash and other entries are only recorded. */
export async function refund(c: Ctx, input: unknown, fetcher = fetch): Promise<void> {
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) throw new Error('Not allowed');
	const r = z.object({ receipt: z.coerce.number().int(), reason: z.string().trim().min(3).max(200),
		amount: z.union([z.literal(''), z.coerce.number().positive().multipleOf(0.01)]).default('') }).parse(input);
	const d = donations(c).find((x) => x.receipt_no === r.receipt);
	if (!d) throw new Error('No such receipt');
	const minor = r.amount === '' ? d.amount_minor : Math.round(r.amount * 100);
	if (minor > d.amount_minor) throw new Error('More than the donation');
	const partial = minor < d.amount_minor;
	const paid = db.prepare('SELECT provider, ref FROM gateway_payments WHERE org_id=? AND receipt_no=?').get(c.orgId, r.receipt) as { provider: string; ref: string } | undefined;
	const keys = paid && (db.prepare('SELECT key_id, secret FROM gateway_keys WHERE org_id=? AND provider=?').get(c.orgId, paid.provider) as { key_id: string; secret: string } | undefined);
	if (paid && !keys) throw new Error('Add the gateway API keys first');
	// Claim the receipt before calling the gateway, so two clicks cannot refund twice.
	db.prepare('INSERT INTO refunds VALUES(?,?,?)').run(c.orgId, r.receipt, r.reason);
	if (partial) db.prepare('INSERT OR REPLACE INTO refund_amounts VALUES(?,?,?)').run(c.orgId, r.receipt, minor);
	if (paid && keys) {
		const stripe = paid.provider === 'stripe';
		// A network error leaves the claim in place: the gateway may have refunded, so check its dashboard.
		const res = await fetcher(stripe ? 'https://api.stripe.com/v1/refunds' : `https://api.razorpay.com/v1/payments/${encodeURIComponent(paid.ref)}/refund`, {
			method: 'POST', signal: AbortSignal.timeout(15_000),
			headers: stripe ? { authorization: `Bearer ${open(keys.secret)}`, 'idempotency-key': `refund-${c.orgId}-${r.receipt}` }
				: { authorization: `Basic ${Buffer.from(`${keys.key_id}:${open(keys.secret)}`).toString('base64')}` },
			body: stripe ? new URLSearchParams({ payment_intent: paid.ref, ...(partial ? { amount: String(minor) } : {}) })
				: partial ? new URLSearchParams({ amount: String(minor) }) : undefined
		});
		if (!res.ok) {
			db.prepare('DELETE FROM refunds WHERE org_id=? AND receipt_no=?').run(c.orgId, r.receipt);
			db.prepare('DELETE FROM refund_amounts WHERE org_id=? AND receipt_no=?').run(c.orgId, r.receipt);
			throw new Error('The gateway rejected the refund');
		}
	}
	audit(c, 'donation.refund', r);
}

export async function emailReceipt(c: Ctx, receiptNo: number, to: string, orgName: string) {
	const d = donations(c).find((x) => x.receipt_no === receiptNo);
	if (!d || !process.env.SMTP_URL) throw new Error('Cannot send');
	const { n } = db.prepare("SELECT COUNT(*) n FROM message_log WHERE org_id=? AND channel='email' AND at>?").get(c.orgId, Date.now() - 864e5) as { n: number };
	if (n >= 200) throw new Error('Daily limit reached');
	db.prepare("INSERT INTO message_log(org_id,channel,at) VALUES(?,'email',?)").run(c.orgId, Date.now());
	await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: z.email().parse(to), subject: `Receipt ${receiptNo} from ${orgName}`,
		text: `${orgName}\nReceipt ${receiptNo}\nReceived Rs ${d.amount_minor / 100} from ${d.donor} towards ${d.fund}.\n\n${note(c.orgId)}` });
	audit(c, 'receipt.email', { receipt: receiptNo });
}
