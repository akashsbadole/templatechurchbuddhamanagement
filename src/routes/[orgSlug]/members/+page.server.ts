import { error, fail } from '@sveltejs/kit';
import { authorize } from '#lib/server/tenant.ts';
import { addMember, directory, requestUpdate, pending, decide } from '#lib/server/members.ts';
import { importCsv } from '#lib/server/features.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

const context = ({ locals, params }: Pick<RequestEvent, 'locals' | 'params'>) =>
	authorize(locals.userId, params.orgSlug, ['owner', 'admin', 'treasurer', 'staff', 'member']) ?? error(403);

export const load: PageServerLoad = (event) => {
	const c = context(event);
	return { slug: event.params.orgSlug, role: c.role, members: directory(c), requests: pending(c) };
};
const handle = (fn: (c: ReturnType<typeof context>, f: Record<string, FormDataEntryValue>) => unknown) => async (event: RequestEvent) => {
	const c = context(event);
	try { fn(c, Object.fromEntries(await event.request.formData())); }
	catch { return fail(400, { message: 'Could not save. Check the fields and your access.' }); }
};
export const actions: Actions = {
	import: async (event) => {
		const c = context(event);
		if (!['owner', 'admin', 'staff'].includes(c.role)) error(403);
		const errors = importCsv(c, String((await event.request.formData()).get('csv')));
		if (errors.length) return fail(400, { message: errors.join('; ') });
	},
	add: handle((c, f) => addMember(c, f)),
	request: handle((c, f) => requestUpdate(c, f)),
	decide: handle((c, f) => decide(c, Number(f.id), f.approve === 'yes'))
};
