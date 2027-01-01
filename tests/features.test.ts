import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
let f: typeof import('../src/lib/server/features.ts');
let m: typeof import('../src/lib/server/members.ts');
beforeAll(async () => {
	process.env.DB_PATH = ':memory:';
	t = await import('../src/lib/server/tenant.ts');
	f = await import('../src/lib/server/features.ts');
	m = await import('../src/lib/server/members.ts');
});
const as = (email: string, slug: string) => t.authorize(t.userFor(t.login(email, 'longpassword1')), slug, ['owner', 'member', 'treasurer'])!;

test('booking, capacity, check-in, roles and CSV', () => {
	t.signup({ name: 'Org', slug: 'org', type: 'temple', email: 'o@x.in', password: 'longpassword1' });
	const owner = as('o@x.in', 'org');
	m.addMember(owner, { name: '=HYPERLINK(1)', visibility: 'staff_only', email: 'm@x.in', password: 'longpassword1' });
	const member = as('m@x.in', 'org');
	const today = new Date().toISOString().slice(0, 10);
	f.addEvent(owner, { title: 'Aarti', starts_at: `${today}T18:00`, capacity: 1 });
	const token = f.book(member, 1, today);
	expect(() => f.book(member, 1, today)).toThrow('Fully booked');
	expect(() => f.checkIn(member, token)).toThrow();
	f.checkIn(owner, token);
	expect(() => f.checkIn(owner, token)).toThrow();
	expect(() => f.donations(member)).toThrow();
	expect(() => f.invite(member, { email: 'z@x.in', password: 'longpassword1', role: 'admin' })).toThrow();
	expect(f.exportCsv(owner)).toContain(`"'=HYPERLINK(1)"`);
	expect(f.importCsv(owner, 'A,,public_in_org\nB,,nobody')).toHaveLength(1);
	expect(f.occurrences('2027-01-01T10:00', true, ['2027-01-08'], '2027-01-01', 2)).toEqual(['2027-01-01', '2027-01-15']);
});
