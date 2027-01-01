import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { addCampaign, campaigns } from '#lib/server/operations.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => { const c = context(e); if (!['owner', 'admin', 'treasurer'].includes(c.role)) error(403); return { slug: e.params.orgSlug, list: campaigns(e.params.orgSlug) }; };
export const actions: Actions = { add: handle((c, f) => addCampaign(c, f)) };
