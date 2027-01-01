import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; process.env.DATA_KEY = 'k'; t = await import('../src/lib/server/tenant.ts'); });

test('certificates are PDF only, encrypted and private to the tenant', async () => {
	const s = await import('../src/lib/server/certificates.ts');
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'temple', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const a = make('aaa'), b = make('bbb');
	const meta = { donor: 'Asha', email: 'a@x.in', year: '2025-26' };
	expect(() => s.addCertificate(a, meta, Buffer.from('<html>'))).toThrow();
	s.addCertificate(a, meta, Buffer.from('%PDF-1.7 PAN'));
	expect(String(t.db.prepare('SELECT pdf FROM certificates').get()!.pdf)).toMatch(/^enc:/);
	expect(s.getCertificate(a, 1).file.toString()).toBe('%PDF-1.7 PAN');
	expect(() => s.getCertificate(b, 1)).toThrow();
	expect(() => s.getCertificate({ ...a, role: 'member' }, 1)).toThrow();
});
