import { error } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { refund } from '#lib/server/receipts.ts';
import { fail } from '@sveltejs/kit';
import { report } from '#lib/server/more.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = (e) => {
	const c = context(e);
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) error(403);
	const from = e.url.searchParams.get('from') || undefined, to = e.url.searchParams.get('to') || undefined;
	return { slug: e.params.orgSlug, ...report(c, from, to) };
};
export const actions: Actions = {
	default: async (e) => {
		const c = context(e);
		try { await refund(c, Object.fromEntries(await e.request.formData())); }
		catch { return fail(400, { message: 'Refund not completed. Check API keys and the gateway dashboard.' }); }
	}
};
