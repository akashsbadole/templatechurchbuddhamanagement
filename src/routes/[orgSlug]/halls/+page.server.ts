import { context, handle } from '#lib/server/web.ts';
import { requestHall, listHalls, decideHall } from '#lib/server/operations.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => { const c = context(e); return { slug: e.params.orgSlug, staff: ['owner', 'admin', 'staff'].includes(c.role), list: listHalls(c) }; };
export const actions: Actions = { add: handle((c, f) => requestHall(c, f)), decide: handle((c, f) => decideHall(c, f.id, f.op === 'approve')) };
