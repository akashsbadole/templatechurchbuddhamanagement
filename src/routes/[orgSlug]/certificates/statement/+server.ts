import { error } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { statementCsv } from '#lib/server/statement.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = (e) => {
	const c = context(e);
	let csv: string;
	try { csv = statementCsv(c, Number(e.url.searchParams.get('year'))); } catch { error(403); }
	return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="donation-statement.csv"' } });
};
