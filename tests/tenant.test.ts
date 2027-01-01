import { test, expect, beforeAll } from 'vitest';
let t: typeof import('../src/lib/server/tenant.ts');
beforeAll(async () => { process.env.DB_PATH = ':memory:'; t = await import('../src/lib/server/tenant.ts'); });
const make = (slug: string) => {
	const userId = t.userFor(t.signup({ name: slug, slug, type: 'temple', email: `${slug}@x.in`, password: 'longpassword1' }));
	return { userId, ctx: t.authorize(userId, slug, ['owner'])! };
};

test('tenant isolation and per-tenant receipts', () => {
	const a = make('aaa'), b = make('bbb');
	expect(t.authorize(a.userId, 'bbb', ['owner', 'admin'])).toBeNull();
	const gift = { donor: 'Asha', fund: 'General', amount: 101 };
	expect([t.donate(a.ctx, gift), t.donate(a.ctx, gift), t.donate(b.ctx, gift)]).toEqual([1, 2, 1]);
	expect(() => t.donate(a.ctx, { ...gift, amount: -5 })).toThrow();
});

test('draft, publish, rollback, and unsafe colour rejected', () => {
	const { ctx } = make('ccc');
	const read = () => t.orgBySlug('ccc')!;
	const original = read().published_config;
	const next = JSON.parse(original);
	next.theme.primary = '#000000';
	t.saveDraft(ctx, next);
	expect(read().published_config).toBe(original);
	t.publish(ctx);
	expect(read().published_config).toContain('#000000');
	t.rollback(ctx);
	expect(read().published_config).toBe(original);
	next.theme.primary = 'red;position:fixed';
	expect(() => t.saveDraft(ctx, next)).toThrow();
});
