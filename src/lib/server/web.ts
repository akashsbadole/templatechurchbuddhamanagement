import { error, fail, type RequestEvent } from '@sveltejs/kit';
import { authorize, type Ctx } from './tenant.ts';
export const context = (e: { locals: App.Locals; params: Partial<Record<string, string>> }) =>
	authorize(e.locals.userId, e.params.orgSlug ?? '', ['owner', 'admin', 'treasurer', 'staff', 'member']) ?? error(403);
export const handle = (fn: (c: Ctx, f: Record<string, string>) => unknown) => async (e: RequestEvent) => {
	const c = context(e);
	const f = Object.fromEntries(await e.request.formData()) as Record<string, string>;
	try { fn(c, f); }
	catch { return fail(400, { message: 'Could not save. Check the fields, your role and availability.' }); }
};
