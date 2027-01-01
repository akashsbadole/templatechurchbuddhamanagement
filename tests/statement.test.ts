import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; process.env.DATA_KEY = 'k'; t = await import('../src/lib/server/tenant.ts'); });

test('PAN is encrypted, never logged, and stays within its tenant', async () => {
	const s = await import('../src/lib/server/statement.ts');
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'temple', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const a = make('aaa'), b = make('bbb');
	t.donate(a, { donor: 'Asha', fund: 'General', amount: 500 });
	const input = { receipt: 1, pan: 'abcde1234f', address: 'Sitabuldi, Nagpur' };
	expect(() => s.saveDonorTax(b, input)).toThrow();
	expect(() => s.saveDonorTax(a, { ...input, pan: 'bad' })).toThrow();
	s.saveDonorTax(a, input);
	expect(String(t.db.prepare('SELECT pan FROM donor_tax').get()!.pan)).toMatch(/^enc:/);
	const now = new Date(), year = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
	expect(s.statementCsv(a, year)).toContain('ABCDE1234F');
	expect(s.statementCsv(b, year)).not.toContain('Asha');
	expect(() => s.statementCsv({ ...a, role: 'staff' }, year)).toThrow();
	expect(JSON.stringify(t.db.prepare('SELECT detail FROM audit_log').all())).not.toContain('ABCDE');
});
