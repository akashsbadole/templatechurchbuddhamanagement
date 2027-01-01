import { context, handle } from '#lib/server/web.ts';
import { invite, changePassword } from '#lib/server/features.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => ({ slug: e.params.orgSlug, owner: context(e).role === 'owner' });
export const actions: Actions = {
	invite: handle((c, f) => invite(c, f)),
	password: handle((c, f) => changePassword(c, f.current, f.next))
};
