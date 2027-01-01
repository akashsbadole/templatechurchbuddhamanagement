import { z } from 'zod';
import { seal } from './secret.ts';
import { db, audit, hash, transaction, type Ctx } from './tenant.ts';

for (const r of db.prepare("SELECT org_id, id, phone FROM members WHERE phone != '' AND phone NOT LIKE 'enc:%'").all()) {
	db.prepare('UPDATE members SET phone=? WHERE org_id=? AND id=?').run(seal(String(r.phone)), r.org_id, r.id);
}

export const NewMember = z.object({
	name: z.string().trim().min(1).max(100),
	household: z.string().trim().max(100).default(''),
	visibility: z.enum(['public_in_org', 'staff_only', 'hidden']),
	email: z.union([z.literal(''), z.email().toLowerCase()]).default(''),
	password: z.string().max(100).default(''),
	phone: z.union([z.literal(''), z.string().regex(/^\+[1-9]\d{7,14}$/, 'Use +countrycode phone format')]).default(''),
	consent: z.enum(['', 'yes']).default('')
}).refine((m) => !m.email || m.password.length >= 10, 'A login needs a password of 10+ characters');
export const Changes = z.object({ name: z.string().trim().min(1).max(100), visibility: NewMember.shape.visibility }).strict();

const isStaff = (c: Ctx) => ['owner', 'admin', 'staff'].includes(c.role);
function requireStaff(c: Ctx) { if (!isStaff(c)) throw new Error('Not allowed'); }
function nextId(table: 'members' | 'households', orgId: number) {
	return (db.prepare(`SELECT COALESCE(MAX(id),0)+1 n FROM ${table} WHERE org_id=?`).get(orgId) as { n: number }).n;
}

export function addMember(c: Ctx, input: unknown) {
	requireStaff(c);
	const m = NewMember.parse(input);
	return transaction(() => {
		let house: number | null = null;
		if (m.household) {
			const found = db.prepare('SELECT id FROM households WHERE org_id=? AND name=?').get(c.orgId, m.household) as { id: number } | undefined;
			house = found?.id ?? nextId('households', c.orgId);
			if (!found) db.prepare('INSERT INTO households(id,org_id,name) VALUES(?,?,?)').run(house, c.orgId, m.household);
		}
		let userId: number | null = null;
		if (m.email) {
			// An existing account is never attached here: that would need the owner's consent.
			userId = Number(db.prepare('INSERT INTO users(email,hash) VALUES(?,?)').run(m.email, hash(m.password)).lastInsertRowid);
			db.prepare("INSERT INTO memberships VALUES(?,?,'member')").run(c.orgId, userId);
		}
		const id = nextId('members', c.orgId);
		db.prepare('INSERT INTO members(id,org_id,household_id,name,visibility,user_id,phone,consent) VALUES(?,?,?,?,?,?,?,?)').run(id, c.orgId, house, m.name, m.visibility, userId, seal(m.phone), m.consent);
		audit(c, 'member.create', { id });
		return id;
	});
}

export function directory(c: Ctx) {
	const allowed = c.role === 'owner' || c.role === 'admin' ? ['public_in_org', 'staff_only', 'hidden']
		: isStaff(c) ? ['public_in_org', 'staff_only'] : ['public_in_org'];
	return db.prepare(`SELECT m.id, m.name, m.visibility, m.status, m.tags, h.name household, COALESCE(m.user_id=?,0) mine FROM members m
		LEFT JOIN households h ON h.org_id=m.org_id AND h.id=m.household_id
		WHERE m.org_id=? AND (m.user_id=? OR m.visibility IN (${allowed.map(() => '?')})) ORDER BY m.name`)
		.all(c.userId, c.orgId, c.userId, ...allowed).map((r) => ({ ...r })) as { id: number; name: string; visibility: string; household: string | null; status: string; tags: string; mine: number }[];
}

export function requestUpdate(c: Ctx, input: unknown) {
	const changes = Changes.parse(input);
	const me = db.prepare('SELECT id FROM members WHERE org_id=? AND user_id=?').get(c.orgId, c.userId) as { id: number } | undefined;
	if (!me) throw new Error('No member record is linked to your login');
	db.prepare('INSERT INTO update_requests(org_id,member_id,changes) VALUES(?,?,?)').run(c.orgId, me.id, JSON.stringify(changes));
}

export function pending(c: Ctx) {
	if (!isStaff(c)) return [];
	return db.prepare("SELECT id, changes FROM update_requests WHERE org_id=? AND status='pending'").all(c.orgId)
		.map((r) => ({ id: Number(r.id), ...Changes.parse(JSON.parse(String(r.changes))) }));
}

export function decide(c: Ctx, id: number, approve: boolean) {
	requireStaff(c);
	transaction(() => {
		const r = db.prepare("SELECT member_id, changes FROM update_requests WHERE id=? AND org_id=? AND status='pending'").get(id, c.orgId) as { member_id: number; changes: string } | undefined;
		if (!r) throw new Error('Request not found');
		if (approve) {
			const x = Changes.parse(JSON.parse(r.changes));
			db.prepare('UPDATE members SET name=?, visibility=? WHERE org_id=? AND id=?').run(x.name, x.visibility, c.orgId, r.member_id);
		}
		db.prepare('UPDATE update_requests SET status=? WHERE id=?').run(approve ? 'approved' : 'rejected', id);
		audit(c, approve ? 'member.approve' : 'member.reject', { request: id });
	});
}
