import { z } from 'zod';
import { db, audit, transaction, type Ctx, type Role } from './tenant.ts';

const need = (c: Ctx, ...roles: Role[]) => { if (!roles.includes(c.role)) throw new Error('Not allowed'); };
const staff = (c: Ctx) => ['owner', 'admin', 'staff'].includes(c.role);
const text = z.string().trim().min(1).max(100);
const when = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
const id = z.coerce.number().int();
const rows = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p).map((r) => ({ ...r })) as T[];

export function addRequest(c: Ctx, input: unknown) {
	const r = z.object({ name: text, body: z.string().trim().min(1).max(500) }).parse(input);
	db.prepare('INSERT INTO requests(org_id,user_id,name,body) VALUES(?,?,?,?)').run(c.orgId, c.userId, r.name, r.body);
	audit(c, 'request.create', {});
}
/** Requests are personal: members see only their own. */
export const listRequests = (c: Ctx) => rows<{ id: number; name: string; body: string; done: number }>(
	`SELECT id,name,body,done FROM requests WHERE org_id=?${staff(c) ? '' : ' AND user_id=?'} ORDER BY done, id DESC`, ...(staff(c) ? [c.orgId] : [c.orgId, c.userId]));
export function completeRequest(c: Ctx, requestId: unknown) {
	need(c, 'owner', 'admin', 'staff');
	db.prepare('UPDATE requests SET done=1 WHERE org_id=? AND id=?').run(c.orgId, id.parse(requestId));
	audit(c, 'request.done', { id: requestId });
}

export function requestHall(c: Ctx, input: unknown) {
	const h = z.object({ hall: text, purpose: text, starts: when, ends: when }).refine((x) => x.ends > x.starts).parse(input);
	db.prepare('INSERT INTO hall_bookings(org_id,user_id,hall,purpose,starts,ends) VALUES(?,?,?,?,?,?)').run(c.orgId, c.userId, h.hall, h.purpose, h.starts, h.ends);
	audit(c, 'hall.request', {});
}
export const listHalls = (c: Ctx) => rows<{ id: number; hall: string; purpose: string; starts: string; ends: string; approved: number }>(
	`SELECT id,hall,purpose,starts,ends,approved FROM hall_bookings WHERE org_id=?${staff(c) ? '' : ' AND (approved=1 OR user_id=?)'} ORDER BY starts`, ...(staff(c) ? [c.orgId] : [c.orgId, c.userId]))
	.map((h) => (staff(c) ? h : { ...h, purpose: h.approved ? 'Booked' : h.purpose }));
export function decideHall(c: Ctx, bookingId: unknown, approve: boolean) {
	need(c, 'owner', 'admin', 'staff');
	const n = id.parse(bookingId);
	transaction(() => {
		const h = db.prepare('SELECT hall,starts,ends FROM hall_bookings WHERE org_id=? AND id=?').get(c.orgId, n) as { hall: string; starts: string; ends: string } | undefined;
		if (!h) throw new Error('Not found');
		if (approve) {
			if (db.prepare('SELECT 1 FROM hall_bookings WHERE org_id=? AND id!=? AND approved=1 AND lower(hall)=lower(?) AND starts<? AND ends>?').get(c.orgId, n, h.hall, h.ends, h.starts)) throw new Error('That time is already booked');
			db.prepare('UPDATE hall_bookings SET approved=1 WHERE org_id=? AND id=?').run(c.orgId, n);
		} else db.prepare('DELETE FROM hall_bookings WHERE org_id=? AND id=?').run(c.orgId, n);
		audit(c, approve ? 'hall.approve' : 'hall.remove', { id: n });
	});
}

export function addItem(c: Ctx, input: unknown) {
	need(c, 'owner', 'admin', 'staff');
	const i = z.object({ item: text, quantity: z.coerce.number().int().min(0).max(1_000_000), location: text }).parse(input);
	db.prepare('INSERT INTO inventory(org_id,item,quantity,location) VALUES(?,?,?,?)').run(c.orgId, i.item, i.quantity, i.location);
	audit(c, 'inventory.add', i);
}
export function adjustItem(c: Ctx, itemId: unknown, change: unknown) {
	need(c, 'owner', 'admin', 'staff');
	const n = id.parse(itemId), by = id.parse(change);
	const res = db.prepare('UPDATE inventory SET quantity=quantity+? WHERE org_id=? AND id=? AND quantity+?>=0').run(by, c.orgId, n, by);
	if (!res.changes) throw new Error('Not enough stock');
	audit(c, 'inventory.adjust', { id: n, by });
}
export const listItems = (c: Ctx) => { need(c, 'owner', 'admin', 'staff'); return rows<{ id: number; item: string; quantity: number; location: string }>('SELECT * FROM inventory WHERE org_id=? ORDER BY item', c.orgId); };

export function addCampaign(c: Ctx, input: unknown) {
	need(c, 'owner', 'admin', 'treasurer');
	const x = z.object({ fund: z.string().trim().min(1).max(50), goal: z.coerce.number().positive().max(100_000_000) }).parse(input);
	db.prepare('INSERT INTO campaigns(org_id,fund,goal_minor) VALUES(?,?,?) ON CONFLICT(org_id,fund) DO UPDATE SET goal_minor=excluded.goal_minor').run(c.orgId, x.fund, Math.round(x.goal * 100));
	audit(c, 'campaign.save', x);
}
/** Public: totals only, never donor names. Money given to a fund with the campaign's name counts, less refunds. */
export const campaigns = (slug: string) => rows<{ fund: string; goal: number; raised: number }>(
	`SELECT k.fund, k.goal_minor/100.0 AS goal, COALESCE(SUM(d.amount_minor - CASE WHEN r.receipt_no IS NULL THEN 0 ELSE COALESCE(a.amount_minor,d.amount_minor) END),0)/100.0 AS raised
	FROM campaigns k JOIN organizations o ON o.id=k.org_id
	LEFT JOIN donations d ON d.org_id=k.org_id AND lower(d.fund)=lower(k.fund)
	LEFT JOIN refunds r ON r.org_id=d.org_id AND r.receipt_no=d.receipt_no
	LEFT JOIN refund_amounts a ON a.org_id=d.org_id AND a.receipt_no=d.receipt_no
	WHERE o.slug=? GROUP BY k.id ORDER BY k.id`, slug);
