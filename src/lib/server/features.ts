import { randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { db, audit, hash, transaction, type Ctx, type Role } from './tenant.ts';
import { addMember, NewMember, directory } from './members.ts';

function need(c: Ctx, ...roles: Role[]) { if (!roles.includes(c.role)) throw new Error('Not allowed'); }
const rows = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).all(...p).map((r) => ({ ...r })) as T[];

export function parseCsv(csv: string): string[][] {
	const rows: string[][] = [[]];
	for (const m of csv.trim().matchAll(/("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g)) {
		const raw = m[1].trim();
		rows.at(-1)!.push(raw.startsWith('"') ? raw.slice(1, -1).replaceAll('""', '"') : raw);
		if (m[2] === '') break;
		if (m[2] !== ',') rows.push([]);
	}
	return rows.filter((r) => r.some(Boolean));
}
export function importCsv(c: Ctx, csv: string): string[] {
	const lines = parseCsv(csv).filter((r, i) => !(i === 0 && r[0].toLowerCase() === 'name'));
	const errors: string[] = [];
	const members = lines.map((line, i) => {
		const [name, household = '', visibility = 'staff_only', phone = '', consent = ''] = line;
		const parsed = NewMember.safeParse({ name, household, visibility, phone, consent });
		if (!parsed.success) errors.push(`Row ${i + 1}: ${parsed.error.issues[0].message}`);
		return parsed.data;
	});
	if (lines.length > 500) errors.push('Import at most 500 rows');
	if (!errors.length) members.forEach((m) => addMember(c, m));
	return errors;
}
// A leading quote stops spreadsheets running a cell as a formula.
const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
export const exportCsv = (c: Ctx) => ['name,household,visibility', ...directory(c).map((m) => [m.name, m.household ?? '', m.visibility].map(cell).join(','))].join('\n');

export const donations = (c: Ctx) => { need(c, 'owner', 'admin', 'treasurer'); return rows<{ receipt_no: number; donor: string; fund: string; amount_minor: number }>('SELECT * FROM donations WHERE org_id=? ORDER BY receipt_no DESC', c.orgId); };

const NewEvent = z.object({ title: z.string().trim().min(1).max(150), starts_at: z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/), weekly: z.string().optional(), capacity: z.coerce.number().int().min(1).max(100000) });
export function addEvent(c: Ctx, input: unknown) {
	need(c, 'owner', 'admin', 'staff');
	const e = NewEvent.parse(input);
	transaction(() => {
		const { n } = db.prepare('SELECT COALESCE(MAX(id),0)+1 n FROM events WHERE org_id=?').get(c.orgId) as { n: number };
		db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?)').run(n, c.orgId, e.title, e.starts_at, e.weekly ? 'FREQ=WEEKLY' : null, e.capacity);
		audit(c, 'event.create', { id: n });
	});
}
export function occurrences(start: string, weekly: boolean, skipped: string[], from: string, count = 4) {
	const day = new Date(`${start.slice(0, 10)}T00:00:00Z`), out: string[] = [];
	for (let i = 0; i < 520 && out.length < count; i++) {
		const date = day.toISOString().slice(0, 10);
		if (date >= from && !skipped.includes(date)) out.push(date);
		if (!weekly) break;
		day.setUTCDate(day.getUTCDate() + 7);
	}
	return out;
}
const today = () => new Date().toISOString().slice(0, 10);
export function events(c: Ctx) {
	return rows<{ id: number; title: string; starts_at: string; rrule: string | null }>('SELECT * FROM events WHERE org_id=?', c.orgId).map((e) => ({
		...e,
		dates: occurrences(e.starts_at, !!e.rrule, rows<{ date: string }>('SELECT date FROM event_exceptions WHERE org_id=? AND event_id=?', c.orgId, e.id).map((x) => x.date), today()),
		duties: rows<{ name: string; duty: string }>('SELECT m.name, a.duty FROM assignments a JOIN members m ON m.org_id=a.org_id AND m.id=a.member_id WHERE a.org_id=? AND a.event_id=?' + (['owner', 'admin', 'staff'].includes(c.role) ? '' : " AND m.visibility='public_in_org'"), c.orgId, e.id)
	}));
}
export function skipDate(c: Ctx, eventId: number, date: string) {
	need(c, 'owner', 'admin', 'staff');
	db.prepare('INSERT OR IGNORE INTO event_exceptions VALUES(?,?,?)').run(c.orgId, eventId, date);
	audit(c, 'event.skip', { eventId, date });
}
export function assign(c: Ctx, eventId: number, memberId: number, duty: string) {
	need(c, 'owner', 'admin', 'staff');
	db.prepare('INSERT OR REPLACE INTO assignments VALUES(?,?,?,?)').run(c.orgId, eventId, memberId, z.string().min(1).max(60).parse(duty));
	audit(c, 'event.assign', { eventId, memberId });
}
export function book(c: Ctx, eventId: number, date: string) {
	return transaction(() => {
		const me = db.prepare('SELECT id FROM members WHERE org_id=? AND user_id=?').get(c.orgId, c.userId) as { id: number } | undefined;
		if (!me) throw new Error('Only members with a login can book');
		const event = events(c).find((e) => e.id === eventId);
		if (!event?.dates.includes(date)) throw new Error('That date is not available');
		const { n } = db.prepare('SELECT COUNT(*) n FROM bookings WHERE org_id=? AND event_id=? AND date=?').get(c.orgId, eventId, date) as { n: number };
		const { capacity } = db.prepare('SELECT capacity FROM events WHERE org_id=? AND id=?').get(c.orgId, eventId) as { capacity: number };
		if (n >= capacity) throw new Error('Fully booked');
		if (db.prepare('SELECT 1 FROM bookings WHERE org_id=? AND event_id=? AND date=? AND member_id=?').get(c.orgId, eventId, date, me.id)) throw new Error('You already booked this date');
		const token = randomBytes(16).toString('hex');
		db.prepare('INSERT INTO bookings(org_id,event_id,member_id,date,qr_token) VALUES(?,?,?,?,?)').run(c.orgId, eventId, me.id, date, token);
		audit(c, 'booking.create', { eventId, date });
		return token;
	});
}
export const myBookings = (c: Ctx) => rows<{ date: string; qr_token: string }>('SELECT b.date,b.qr_token FROM bookings b JOIN members m ON m.org_id=b.org_id AND m.id=b.member_id WHERE b.org_id=? AND m.user_id=?', c.orgId, c.userId);
export function checkIn(c: Ctx, token: string) {
	need(c, 'owner', 'admin', 'staff');
	const { changes } = db.prepare('UPDATE bookings SET checked_in_at=CURRENT_TIMESTAMP WHERE org_id=? AND qr_token=? AND date=? AND checked_in_at IS NULL').run(c.orgId, token.trim(), today());
	if (!changes) throw new Error('Invalid, already used, or not for today');
	audit(c, 'booking.checkin', {});
}

const Invite = z.object({ email: z.email().toLowerCase(), password: z.string().min(10).max(100), role: z.enum(['admin', 'treasurer', 'staff']) });
export function invite(c: Ctx, input: unknown) {
	need(c, 'owner');
	const i = Invite.parse(input);
	transaction(() => {
		const id = db.prepare('INSERT INTO users(email,hash) VALUES(?,?)').run(i.email, hash(i.password)).lastInsertRowid;
		db.prepare('INSERT INTO memberships VALUES(?,?,?)').run(c.orgId, id, i.role);
		audit(c, 'team.add', { email: i.email, role: i.role });
	});
}
export function changePassword(c: Ctx, current: string, next: string) {
	const u = db.prepare('SELECT hash FROM users WHERE id=?').get(c.userId) as { hash: string };
	if (!timingSafeEqual(Buffer.from(hash(current, u.hash.split(':')[0])), Buffer.from(u.hash)) || next.length < 10) throw new Error('Check your current password; the new one needs 10+ characters');
	db.prepare('UPDATE users SET hash=? WHERE id=?').run(hash(next), c.userId);
	db.prepare('DELETE FROM sessions WHERE user_id=?').run(c.userId);
}
