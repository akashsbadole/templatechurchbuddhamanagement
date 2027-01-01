import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { z } from 'zod';
import schema from './schema.sql?raw';
import { Config, presets, type Kind } from '../config.ts';

export const db = new DatabaseSync(process.env.DB_PATH || 'sanctum.db');
db.exec(schema);
// Databases created before 'vihar' have an older CHECK constraint, so rebuild that one table.
const ddl = String(db.prepare("SELECT sql FROM sqlite_master WHERE name='organizations'").get()!.sql);
if (!ddl.includes("'vihar'")) {
	db.exec(`PRAGMA foreign_keys=OFF; BEGIN;
	${ddl.replace('organizations', 'organizations_new').replace("'temple',", "'temple','vihar',")};
	INSERT INTO organizations_new SELECT * FROM organizations; DROP TABLE organizations;
	ALTER TABLE organizations_new RENAME TO organizations; COMMIT; PRAGMA foreign_keys=ON;`);
}
for (const col of ['phone', 'consent']) {
	if (!db.prepare('PRAGMA table_info(members)').all().some((c) => c.name === col)) db.exec(`ALTER TABLE members ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`);
}
if (!db.prepare('PRAGMA table_info(members)').all().some((c) => c.name === 'user_id')) db.exec('ALTER TABLE members ADD COLUMN user_id INTEGER REFERENCES users');
export type Role = 'owner' | 'admin' | 'treasurer' | 'staff' | 'member';
export interface Org { id: number; slug: string; name: string; institution_type: Kind; draft_config: string; published_config: string }

if (!db.prepare('PRAGMA table_info(bookings)').all().some((c) => c.name === 'checked_in_at')) db.exec('ALTER TABLE bookings ADD COLUMN checked_in_at TEXT');
const fails = new Map<string, { n: number; until: number }>();

export const Signup = z.object({
	name: z.string().trim().min(2).max(80),
	slug: z.string().regex(/^[a-z0-9-]{3,40}$/),
	type: z.enum(['church', 'temple', 'vihar', 'custom']),
	email: z.email().toLowerCase(),
	password: z.string().min(10).max(100)
});
export const Donation = z.object({
	donor: z.string().trim().min(1).max(100),
	fund: z.string().trim().min(1).max(50),
	amount: z.coerce.number().positive().max(10_000_000).multipleOf(0.01)
});

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const hash = (pw: string, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(pw, salt, 64).toString('hex')}`;
export function transaction<T>(fn: () => T): T {
	db.exec('BEGIN IMMEDIATE');
	try { const out = fn(); db.exec('COMMIT'); return out; }
	catch (e) { db.exec('ROLLBACK'); throw e; }
}
function session(userId: number) {
	const token = randomBytes(32).toString('hex');
	db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(sha(token), userId, Date.now() + 6048e5);
	return token;
}
export function signup(input: z.infer<typeof Signup>) {
	const d = Signup.parse(input);
	return transaction(() => {
		const config = JSON.stringify(presets[d.type === 'temple' ? 'Saffron' : d.type === 'vihar' ? 'Dhamma' : 'Chapel']);
		const user = Number(db.prepare('INSERT INTO users(email,hash) VALUES(?,?)').run(d.email, hash(d.password)).lastInsertRowid);
		const org = db.prepare('INSERT INTO organizations(slug,name,institution_type,draft_config,published_config) VALUES(?,?,?,?,?)').run(d.slug, d.name, d.type, config, config);
		db.prepare("INSERT INTO memberships VALUES(?,?,'owner')").run(org.lastInsertRowid, user);
		return session(user);
	});
}
export function login(email: string, password: string) {
	const key = email.toLowerCase(), f = fails.get(key);
	if (f && f.until > Date.now() && f.n >= 5) throw new Error('Too many attempts');
	const u = db.prepare('SELECT id,hash FROM users WHERE email=?').get(email.toLowerCase()) as { id: number; hash: string } | undefined;
	if (!u || !timingSafeEqual(Buffer.from(hash(password, u.hash.split(':')[0])), Buffer.from(u.hash))) {
		fails.set(key, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 9e5 });
		throw new Error('Wrong email or password');
	}
	fails.delete(key);
	return session(u.id);
}
export const logout = (token: string) => db.prepare('DELETE FROM sessions WHERE token=?').run(sha(token));
export const userFor = (token: string) =>
	(db.prepare('SELECT user_id FROM sessions WHERE token=? AND expires>?').get(sha(token), Date.now()) as { user_id: number } | undefined)?.user_id;
export const orgBySlug = (slug: string) => db.prepare('SELECT * FROM organizations WHERE slug=?').get(slug) as unknown as Org | undefined;

/** The only way to get a tenant context: proves this user holds an allowed role in this org. */
export function authorize(userId: number | undefined, slug: string, roles: Role[]) {
	const row = userId ? (db.prepare('SELECT o.id org, m.role FROM organizations o JOIN memberships m ON m.org_id=o.id WHERE o.slug=? AND m.user_id=?').get(slug, userId) as { org: number; role: Role } | undefined) : undefined;
	if (!userId || !row || !roles.includes(row.role)) return null;
	return { orgId: row.org, userId, role: row.role };
}
export type Ctx = NonNullable<ReturnType<typeof authorize>>;
export const audit = (c: Ctx, action: string, detail: unknown) =>
	db.prepare('INSERT INTO audit_log(org_id,user_id,action,detail) VALUES(?,?,?,?)').run(c.orgId, c.userId, action, JSON.stringify(detail));

export function saveDraft(c: Ctx, config: Config) {
	transaction(() => {
		db.prepare('UPDATE organizations SET draft_config=? WHERE id=?').run(JSON.stringify(Config.parse(config)), c.orgId);
		audit(c, 'theme.draft', {});
	});
}
export function publish(c: Ctx) {
	transaction(() => {
		db.prepare('INSERT INTO config_history(org_id,config) SELECT id,published_config FROM organizations WHERE id=?').run(c.orgId);
		db.prepare('UPDATE organizations SET published_config=draft_config WHERE id=?').run(c.orgId);
		audit(c, 'theme.publish', {});
	});
}
export function rollback(c: Ctx) {
	transaction(() => {
		const last = db.prepare('SELECT id,config FROM config_history WHERE org_id=? ORDER BY id DESC LIMIT 1').get(c.orgId) as { id: number; config: string } | undefined;
		if (!last) throw new Error('Nothing to roll back to');
		db.prepare('UPDATE organizations SET published_config=?, draft_config=? WHERE id=?').run(last.config, last.config, c.orgId);
		db.prepare('DELETE FROM config_history WHERE id=?').run(last.id);
		audit(c, 'theme.rollback', {});
	});
}
export function donate(c: Ctx, input: unknown) {
	const d = Donation.parse(input);
	return transaction(() => {
		const { n } = db.prepare('SELECT COALESCE(MAX(receipt_no),0)+1 n FROM donations WHERE org_id=?').get(c.orgId) as { n: number };
		db.prepare('INSERT INTO donations(org_id,receipt_no,fund,donor,amount_minor) VALUES(?,?,?,?,?)').run(c.orgId, n, d.fund, d.donor, Math.round(d.amount * 100));
		audit(c, 'donation.create', { receipt: n });
		return n;
	});
}
