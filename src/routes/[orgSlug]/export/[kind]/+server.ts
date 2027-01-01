import { error } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { exportTable } from '#lib/server/messages.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = (e) => {
	const c = context(e);
	let csv: string;
	try { csv = exportTable(c, e.params.kind); } catch { error(403); }
	return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${e.params.kind}.csv"` } });
};
