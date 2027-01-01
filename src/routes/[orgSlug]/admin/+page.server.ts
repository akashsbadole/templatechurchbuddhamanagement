import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { overview, setRole, contact, eraseMember, change } from '#lib/server/admin.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => {
	const c = context(e);
	if (c.role !== 'owner' && c.role !== 'admin') error(403);
	return { slug: e.params.orgSlug, owner: c.role === 'owner', ...overview(c) };
};
export const actions: Actions = {
	role: handle((c, f) => setRole(c, f.id, f.role)),
	contact: handle((c, f) => contact(c, f)),
	erase: handle((c, f) => eraseMember(c, f.id)),
	change: handle((c, f) => change(c, f))
};
