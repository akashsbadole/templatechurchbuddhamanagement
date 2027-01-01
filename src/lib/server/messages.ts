import { z } from 'zod';
import { open } from './secret.ts';
import { db, audit, type Ctx } from './tenant.ts';

const Message = z.object({ channel: z.enum(['sms', 'whatsapp']), text: z.string().trim().min(1).max(500) });
const DAILY_LIMIT = 500;

export async function broadcast(c: Ctx, input: unknown, fetcher = fetch) {
	if (c.role !== 'owner' && c.role !== 'admin') throw new Error('Not allowed');
	const m = Message.parse(input);
	const { TWILIO_SID: sid, TWILIO_TOKEN: token } = process.env;
	const wa = m.channel === 'whatsapp';
	const from = wa ? process.env.TWILIO_WHATSAPP_FROM : process.env.TWILIO_SMS_FROM;
	// Business-initiated WhatsApp messages need a template approved by WhatsApp; its variable {{1}} gets the text.
	const template = process.env.TWILIO_WHATSAPP_TEMPLATE;
	if (!sid || !token || !from || (wa && !template)) throw new Error('This channel is not configured');
	const to = [...new Set(db.prepare("SELECT phone FROM members WHERE org_id=? AND consent='yes' AND phone!='' AND status='active'").all(c.orgId).map((r) => open(String(r.phone))))];
	const { n } = db.prepare('SELECT COUNT(*) n FROM message_log WHERE org_id=? AND at>?').get(c.orgId, Date.now() - 864e5) as { n: number };
	if (n + to.length > DAILY_LIMIT) throw new Error('Daily message limit reached');
	let sent = 0;
	for (const phone of to) {
		db.prepare('INSERT INTO message_log(org_id,channel,at) VALUES(?,?,?)').run(c.orgId, m.channel, Date.now());
		const body = new URLSearchParams(wa
			? { To: `whatsapp:${phone}`, From: `whatsapp:${from}`, ContentSid: template!, ContentVariables: JSON.stringify({ '1': m.text }) }
			: { To: phone, From: from, Body: m.text });
		try {
			const res = await fetcher(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: 'POST', body, signal: AbortSignal.timeout(10_000), headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}` } });
			if (res.ok) sent++;
		} catch { /* counted as failed */ }
	}
	audit(c, 'message.broadcast', { channel: m.channel, sent, failed: to.length - sent });
	return { sent, failed: to.length - sent };
}

export function exportTable(c: Ctx, kind: string): string {
	const sql = {
		donations: 'SELECT receipt_no,donor,fund,amount_minor/100.0 AS amount FROM donations WHERE org_id=?',
		expenses: 'SELECT title,amount_minor/100.0 AS amount FROM expenses WHERE org_id=?',
		contacts: 'SELECT name,phone,consent,status,tags FROM members WHERE org_id=?',
		audit: 'SELECT at,user_id,action,detail FROM audit_log WHERE org_id=?'
	}[kind];
	const allowed = kind === 'donations' || kind === 'expenses' ? ['owner', 'admin', 'treasurer'] : ['owner', 'admin'];
	if (!sql || !allowed.includes(c.role)) throw new Error('Not allowed');
	const rows = db.prepare(sql).all(c.orgId).map((r) => ('phone' in r ? { ...r, phone: open(String(r.phone)) } : r));
	const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
	audit(c, 'data.export', { kind });
	return rows.length ? [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).map(cell).join(','))].join('\n') : '';
}
