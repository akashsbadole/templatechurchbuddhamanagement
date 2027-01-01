import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); });

test('requests, halls, stock and campaigns respect roles and tenants', async () => {
	const o = await import('../src/lib/server/operations.ts');
	await import('../src/lib/server/receipts.ts');
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'vihar', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const a = make('aaa'), b = make('bbb');
	const member = { ...a, userId: 999, role: 'member' as const };

	o.addRequest(a, { name: 'Family', body: 'Private' });
	expect(o.listRequests(member)).toEqual([]);
	expect(o.listRequests(b)).toEqual([]);

	const slot = { hall: 'Main', purpose: 'Wedding', starts: '2027-02-01T10:00', ends: '2027-02-01T12:00' };
	o.requestHall(a, slot);
	o.requestHall(a, { ...slot, starts: '2027-02-01T11:00', ends: '2027-02-01T13:00' });
	expect(() => o.decideHall(b, 1, true)).toThrow();
	o.decideHall(a, 1, true);
	expect(() => o.decideHall(a, 2, true)).toThrow('already booked');
	expect(o.listHalls(member)[0].purpose).toBe('Booked');

	o.addItem(a, { item: 'Lamp', quantity: 2, location: 'Store' });
	expect(() => o.adjustItem(a, 1, -3)).toThrow();
	expect(() => o.adjustItem(b, 1, 1)).toThrow();

	o.addCampaign(a, { fund: 'Roof', goal: 1000 });
	t.donate(a, { donor: 'X', fund: 'roof', amount: 250 });
	expect(o.campaigns('aaa')).toEqual([{ fund: 'Roof', goal: 1000, raised: 250 }]);
	expect(o.campaigns('bbb')).toEqual([]);
});
