import { error, fail } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { addCertificate, listCertificates, removeCertificate, sendCertificate } from '#lib/server/certificates.ts';
import { saveDonorTax } from '#lib/server/statement.ts';
import { isVerified } from '#lib/server/more.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';
const money = (e: Parameters<typeof context>[0]) => {
	const c = context(e);
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) error(403);
	return c;
};
export const load: PageServerLoad = (e) => { const c = money(e); return { slug: e.params.orgSlug, list: listCertificates(c) }; };
const act = (fn: (c: ReturnType<typeof money>, f: FormData) => unknown) => async (e: RequestEvent) => {
	const c = money(e);
	try { await fn(c, await e.request.formData()); }
	catch { return fail(400, { message: 'Not done. Use a PDF under 400 KB; check DATA_KEY, email settings and that your email is verified.' }); }
};
export const actions: Actions = {
	add: act(async (c, f) => addCertificate(c, Object.fromEntries(f), Buffer.from(await (f.get('pdf') as File).arrayBuffer()))),
	tax: act((c, f) => saveDonorTax(c, Object.fromEntries(f))),
	send: act((c, f) => { if (!isVerified(c.userId)) throw new Error('Unverified'); return sendCertificate(c, Number(f.get('id'))); }),
	remove: act((c, f) => removeCertificate(c, Number(f.get('id'))))
};
