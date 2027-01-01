import { seal, open } from './secret.ts';
import { z } from 'zod';
import { db, audit, transaction, type Ctx, type Role } from './tenant.ts';

const need = (c: Ctx, ...roles: Role[]) => { if (!roles.includes(c.role)) throw new Error('Not allowed'); };
const id = z.coerce.number().int();
const text = z.string().trim().min(1).max(150);
const list = (c: Ctx, sql: string) => db.prepare(sql).all(c.orgId).map((r) => ({ ...r })) as Record<string, string | number>[];

export function overview(c: Ctx) {
	need(c, 'owner', 'admin');
	return {
		team: list(c, 'SELECT u.id,u.email,m.role FROM memberships m JOIN users u ON u.id=m.user_id WHERE m.org_id=?'),
		members: list(c, 'SELECT id,name,phone,consent FROM members WHERE org_id=?').map((m): Record<string, string | number> => ({ ...m, phone: open(String(m.phone)) })),
		households: list(c, 'SELECT id,name FROM households WHERE org_id=?'),
		events: list(c, 'SELECT id,title,capacity FROM events WHERE org_id=?'),
		expenses: list(c, 'SELECT id,title,amount_minor FROM expenses WHERE org_id=?'),
		donations: list(c, 'SELECT receipt_no,donor,fund FROM donations WHERE org_id=?')
	};
}
export function setRole(c: Ctx, userId: unknown, role: string) {
	need(c, 'owner');
	const next = z.enum(['admin', 'treasurer', 'staff', 'member', 'remove']).parse(role);
	const where = "WHERE org_id=? AND user_id=? AND role!='owner'";
	const res = next === 'remove' ? db.prepare(`DELETE FROM memberships ${where}`).run(c.orgId, id.parse(userId))
		: db.prepare(`UPDATE memberships SET role=? ${where}`).run(next, c.orgId, id.parse(userId));
	if (!res.changes) throw new Error('Cannot change that account');
	audit(c, 'team.role', { userId, role: next });
}
export function contact(c: Ctx, f: Record<string, string>) {
	need(c, 'owner', 'admin');
	const phone = z.union([z.literal(''), z.string().regex(/^\+[1-9]\d{7,14}$/)]).parse(f.phone);
	db.prepare('UPDATE members SET phone=?, consent=? WHERE org_id=? AND id=?').run(seal(phone), f.consent === 'yes' ? 'yes' : '', c.orgId, id.parse(f.id));
	audit(c, 'member.contact', { id: f.id });
}
/** Removes a person's data. Donation records stay, because they are accounting records. */
export function eraseMember(c: Ctx, memberId: unknown) {
	need(c, 'owner', 'admin');
	const n = id.parse(memberId);
	transaction(() => {
		const m = db.prepare('SELECT user_id FROM members WHERE org_id=? AND id=?').get(c.orgId, n) as { user_id: number | null } | undefined;
		if (!m) throw new Error('Not found');
		for (const table of ['bookings', 'assignments', 'update_requests']) db.prepare(`DELETE FROM ${table} WHERE org_id=? AND member_id=?`).run(c.orgId, n);
		db.prepare('DELETE FROM members WHERE org_id=? AND id=?').run(c.orgId, n);
		db.prepare("DELETE FROM memberships WHERE org_id=? AND user_id=? AND role='member'").run(c.orgId, m.user_id);
		audit(c, 'member.erase', { id: n });
	});
}
export function change(c: Ctx, f: Record<string, string>) {
	need(c, 'owner', 'admin');
	const n = id.parse(f.id), del = f.op === 'delete';
	transaction(() => {
		if (f.kind === 'event') {
			if (del) {
				for (const table of ['bookings', 'assignments', 'event_exceptions']) db.prepare(`DELETE FROM ${table} WHERE org_id=? AND event_id=?`).run(c.orgId, n);
				db.prepare('DELETE FROM events WHERE org_id=? AND id=?').run(c.orgId, n);
			} else db.prepare('UPDATE events SET title=?, capacity=? WHERE org_id=? AND id=?').run(text.parse(f.title), id.min(1).parse(f.capacity), c.orgId, n);
		} else if (f.kind === 'household') {
			if (del) {
				db.prepare('UPDATE members SET household_id=NULL WHERE org_id=? AND household_id=?').run(c.orgId, n);
				db.prepare('DELETE FROM households WHERE org_id=? AND id=?').run(c.orgId, n);
			} else db.prepare('UPDATE households SET name=? WHERE org_id=? AND id=?').run(text.parse(f.title), c.orgId, n);
		} else if (f.kind === 'expense' && del) db.prepare('DELETE FROM expenses WHERE org_id=? AND id=?').run(c.orgId, n);
		// Donations can be corrected but never deleted, so receipt numbers stay complete.
		else if (f.kind === 'donation' && !del) db.prepare('UPDATE donations SET donor=?, fund=? WHERE org_id=? AND receipt_no=?').run(text.parse(f.donor), text.parse(f.fund), c.orgId, n);
		else throw new Error('Unsupported change');
		audit(c, `${f.kind}.${del ? 'delete' : 'edit'}`, f);
	});
}
