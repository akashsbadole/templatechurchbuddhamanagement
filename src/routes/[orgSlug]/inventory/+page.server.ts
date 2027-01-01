import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { addItem, adjustItem, listItems } from '#lib/server/operations.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => { const c = context(e); if (!['owner', 'admin', 'staff'].includes(c.role)) error(403); return { slug: e.params.orgSlug, list: listItems(c) }; };
export const actions: Actions = { add: handle((c, f) => addItem(c, f)), adjust: handle((c, f) => adjustItem(c, f.id, f.by)) };
