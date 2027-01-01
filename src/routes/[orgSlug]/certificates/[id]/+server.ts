import { error } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { getCertificate } from '#lib/server/certificates.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = (e) => {
	const c = context(e);
	let file: Buffer;
	try { file = getCertificate(c, Number(e.params.id)).file; } catch { error(403); }
	return new Response(new Uint8Array(file), { headers: { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="certificate.pdf"' } });
};
