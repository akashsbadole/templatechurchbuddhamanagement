import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { donate } from '#lib/server/tenant.ts';
import { donations } from '#lib/server/features.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => {
	const c = context(e);
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) error(403);
	return { slug: e.params.orgSlug, list: donations(c) };
};
export const actions: Actions = {
	default: handle((c, f) => {
		if (!['owner', 'admin', 'treasurer'].includes(c.role)) throw new Error('Not allowed');
		donate(c, f);
	})
};
