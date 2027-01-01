import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
let f: typeof import('../src/lib/server/features.ts');
let m: typeof import('../src/lib/server/members.ts');
let x: typeof import('../src/lib/server/extra.ts');
beforeAll(async () => {
	process.env.DB_PATH = ':memory:'; process.env.DATA_KEY = 'k';
	t = await import('../src/lib/server/tenant.ts');
	f = await import('../src/lib/server/features.ts');
	m = await import('../src/lib/server/members.ts');
	x = await import('../src/lib/server/extra.ts');
});
const owner = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'temple', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
const today = new Date().toISOString().slice(0, 10);

test('privacy, double booking, injection, lockout and tampering', async () => {
	const c = owner('sec');
	m.addMember(c, { name: 'Hidden', visibility: 'hidden' });
	m.addMember(c, { name: 'Me', visibility: 'staff_only', email: 'me@x.in', password: 'longpassword1' });
	const me = t.authorize(t.userFor(t.login('me@x.in', 'longpassword1')), 'sec', ['member'])!;
	f.addEvent(c, { title: 'Aarti', starts_at: `${today}T18:00`, capacity: 5 });
	f.assign(c, 1, 1, 'Flowers');
	// a member must not learn hidden people's names from volunteer duties
	expect(JSON.stringify(f.events(me))).not.toContain('Hidden');
	// staff cannot edit a record they are not allowed to see
	expect(() => x.editMember({ ...c, role: 'staff' }, { id: 1, name: 'Changed', status: 'active', tags: '' })).toThrow();
	f.book(me, 1, today);
	expect(() => f.book(me, 1, today)).toThrow('already');

	expect(t.orgBySlug("sec' OR '1'='1")).toBeUndefined();
	expect(() => t.login("sec@x.in' --", 'x')).toThrow();
	for (let i = 0; i < 5; i++) expect(() => t.login('sec@x.in', 'bad')).toThrow('Wrong');
	expect(() => t.login('sec@x.in', 'longpassword1')).toThrow('Too many');

	const s = await import('../src/lib/server/secret.ts');
	const sealed = s.seal('topsecret');
	const raw = Buffer.from(sealed.slice(4), 'base64');
	raw[raw.length - 1] ^= 1;
	expect(() => s.open('enc:' + raw.toString('base64'))).toThrow();
});
