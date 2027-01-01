import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
let m: typeof import('../src/lib/server/members.ts');
beforeAll(async () => {
	process.env.DB_PATH = ':memory:';
	t = await import('../src/lib/server/tenant.ts');
	m = await import('../src/lib/server/members.ts');
});
const owner = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'church', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;

test('visibility, approval and tenant isolation', () => {
	const a = owner('aaa'), b = owner('bbb');
	m.addMember(a, { name: 'Secret', visibility: 'hidden' });
	m.addMember(a, { name: 'Ravi', visibility: 'staff_only', email: 'ravi@x.in', password: 'longpassword1' });
	const ravi = t.authorize(t.userFor(t.login('ravi@x.in', 'longpassword1')), 'aaa', ['member'])!;
	expect(m.directory(ravi).map((r) => r.name)).toEqual(['Ravi']);
	expect(() => m.addMember(ravi, { name: 'X', visibility: 'hidden' })).toThrow();
	m.requestUpdate(ravi, { name: 'Ravi K', visibility: 'public_in_org' });
	const [request] = m.pending(a);
	expect(() => m.decide(b, request.id, true)).toThrow();
	expect(() => m.decide(ravi, request.id, true)).toThrow();
	m.decide(a, request.id, true);
	expect(m.directory(ravi)[0].name).toBe('Ravi K');
	expect(m.directory(b)).toEqual([]);
});
