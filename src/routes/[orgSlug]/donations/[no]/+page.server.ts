import { error, fail } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { donations } from '#lib/server/features.ts';
import { orgBySlug } from '#lib/server/tenant.ts';
import { note, emailReceipt } from '#lib/server/receipts.ts';
import { isVerified } from '#lib/server/more.ts';
import type { Actions, PageServerLoad } from './$types';
const money = (e: Parameters<typeof context>[0]) => {
	const c = context(e);
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) error(403);
	return c;
};
export const load: PageServerLoad = (e) => {
	const c = money(e);
	const d = donations(c).find((x) => x.receipt_no === Number(e.params.no)) ?? error(404);
	return { d, org: orgBySlug(e.params.orgSlug)!.name, note: note(c.orgId) };
};
export const actions: Actions = {
	default: async (e) => {
		const c = money(e);
		if (!isVerified(c.userId)) return fail(403, { message: 'Verify your email first' });
		try { await emailReceipt(c, Number(e.params.no), String((await e.request.formData()).get('to')), orgBySlug(e.params.orgSlug)!.name); }
		catch { return fail(400, { message: 'Not sent. Check the address and email settings.' }); }
		return { message: 'Receipt sent' };
	}
};
