import { error, fail } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { isVerified } from '#lib/server/more.ts';
import { broadcast } from '#lib/server/messages.ts';
import type { Actions, PageServerLoad } from './$types';
const admin = (e: Parameters<typeof context>[0]) => {
	const c = context(e);
	if (c.role !== 'owner' && c.role !== 'admin') error(403);
	return c;
};
export const load: PageServerLoad = (e) => { admin(e); return { slug: e.params.orgSlug }; };
export const actions: Actions = {
	default: async (e) => {
		const c = admin(e);
		if (!isVerified(c.userId)) return fail(403, { message: 'Verify your email before sending messages' });
		try {
			const r = await broadcast(c, Object.fromEntries(await e.request.formData()));
			return { message: `Sent ${r.sent}, failed ${r.failed}` };
		} catch { return fail(400, { message: 'Not sent. Check the message, provider settings and daily limit.' }); }
	}
};
