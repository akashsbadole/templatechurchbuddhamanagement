import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); });

test('YouTube links are parsed strictly and live video stays in its tenant', async () => {
	await import('../src/lib/server/extra.ts');
	const l = await import('../src/lib/server/live.ts');
	for (const link of ['https://youtu.be/abcdefghijk?si=1', 'https://www.youtube.com/live/abcdefghijk', 'abcdefghijk']) expect(l.youtube(link)).toEqual({ video: 'abcdefghijk' });
	expect(l.youtube('UC' + 'a'.repeat(22))).toEqual({ channel: 'UC' + 'a'.repeat(22) });
	for (const bad of ['https://evil.test/watch?v=abcdefghijk', 'javascript:alert(1)', '"><script>']) expect(l.youtube(bad)).toBeNull();
	const make = (slug: string) => t.authorize(t.userFor(t.signup({ name: slug, slug, type: 'temple', email: `${slug}@x.in`, password: 'longpassword1' })), slug, ['owner'])!;
	const a = make('aaa');
	make('bbb');
	l.saveLive(a, { source: 'abcdefghijk', title: 'Aarti', starts: '', chat: 'on' });
	expect(l.liveFor('aaa').live?.video).toBe('abcdefghijk');
	expect(l.liveFor('bbb').live).toBeNull();
	expect(() => l.saveLive({ ...a, role: 'member' }, { source: 'abcdefghijk' })).toThrow();
});
