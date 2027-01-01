import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); });

test('vihar messaging reaches only consenting members of this tenant', async () => {
	const { broadcast, exportTable } = await import('../src/lib/server/messages.ts');
	const { addMember } = await import('../src/lib/server/members.ts');
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'vihar', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const a = make('aaa'), b = make('bbb');
	addMember(a, { name: 'Yes', visibility: 'staff_only', phone: '+919000000001', consent: 'yes' });
	addMember(a, { name: 'No', visibility: 'staff_only', phone: '+919000000002' });
	addMember(b, { name: 'Other', visibility: 'staff_only', phone: '+919000000003', consent: 'yes' });
	Object.assign(process.env, { TWILIO_SID: 'AC1', TWILIO_TOKEN: 't', TWILIO_SMS_FROM: '+15550000000' });
	const sent: string[] = [];
	await broadcast(a, { channel: 'sms', text: 'Vandana at 7' }, async (_u, init) => { sent.push((init!.body as URLSearchParams).get('To')!); return new Response('{}'); });
	expect(sent).toEqual(['+919000000001']);
	expect(exportTable(a, 'contacts')).not.toContain('Other');
	expect(() => exportTable({ ...a, role: 'member' }, 'contacts')).toThrow();
});
