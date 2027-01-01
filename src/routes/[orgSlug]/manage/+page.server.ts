import { error } from '@sveltejs/kit';
import { context, handle } from '#lib/server/web.ts';
import { saveStripe } from '#lib/server/more.ts';
import { saveKeys, saveNote } from '#lib/server/receipts.ts';
import { directory } from '#lib/server/members.ts';
import { editMember, addExpense, announce, deletePost, saveSettings, publicInfo } from '#lib/server/extra.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => {
	const c = context(e);
	if (c.role === 'member') error(403);
	return { slug: e.params.orgSlug, role: c.role, members: c.role === 'treasurer' ? [] : directory(c), ...publicInfo(e.params.orgSlug) };
};
export const actions: Actions = {
	member: handle((c, f) => editMember(c, f)),
	expense: handle((c, f) => addExpense(c, f)),
	post: handle((c, f) => announce(c, f.body)),
	remove: handle((c, f) => deletePost(c, Number(f.id))),
	stripe: handle((c, f) => saveStripe(c, f)),
	keys: handle((c, f) => saveKeys(c, f)),
	note: handle((c, f) => saveNote(c, f.note)),
	settings: handle((c, f) => saveSettings(c, f))
};
