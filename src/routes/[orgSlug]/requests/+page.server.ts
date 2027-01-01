import { context, handle } from '#lib/server/web.ts';
import { addRequest, listRequests, completeRequest } from '#lib/server/operations.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => { const c = context(e); return { slug: e.params.orgSlug, staff: ['owner', 'admin', 'staff'].includes(c.role), list: listRequests(c) }; };
export const actions: Actions = { add: handle((c, f) => addRequest(c, f)), done: handle((c, f) => completeRequest(c, f.id)) };
