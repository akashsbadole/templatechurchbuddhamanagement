import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; process.env.DATA_KEY = 'test-key'; t = await import('../src/lib/server/tenant.ts'); });

test('removed staff lose access, erase is tenant scoped, secrets are sealed, CSV commas', async () => {
	const a = await import('../src/lib/server/admin.ts');
	const f = await import('../src/lib/server/features.ts');
	const s = await import('../src/lib/server/secret.ts');
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'vihar', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const one = make('aaa'), two = make('bbb');
	f.invite(one, { email: 's@x.in', password: 'longpassword1', role: 'staff' });
	const staffId = t.userFor(t.login('s@x.in', 'longpassword1'));
	expect(() => a.setRole(two, staffId, 'remove')).toThrow();
	a.setRole(one, staffId, 'remove');
	expect(t.authorize(staffId, 'aaa', ['staff'])).toBeNull();
	expect(() => a.setRole(one, one.userId, 'remove')).toThrow();
	expect(f.importCsv(one, '"Patil, Asha",Home,staff_only')).toEqual([]);
	expect(a.overview(one).members[0].name).toBe('Patil, Asha');
	expect(() => a.eraseMember(two, 1)).toThrow();
	a.eraseMember(one, 1);
	expect(a.overview(one).members).toEqual([]);
	const sealed = s.seal('whsec_abc');
	expect(sealed).not.toContain('whsec');
	expect(s.open(sealed)).toBe('whsec_abc');
});
