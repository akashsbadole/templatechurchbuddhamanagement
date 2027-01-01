import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { saveLive, stopLive, addVideo, removeVideo, liveFor } from '#lib/server/live.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => {
	if (!['owner', 'admin', 'staff'].includes(context(e).role)) error(403);
	return { slug: e.params.orgSlug, ...liveFor(e.params.orgSlug) };
};
export const actions: Actions = { save: handle((c, f) => saveLive(c, f)), stop: handle((c) => stopLive(c)), add: handle((c, f) => addVideo(c, f)), remove: handle((c, f) => removeVideo(c, Number(f.id))) };
