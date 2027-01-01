import { error } from '@sveltejs/kit';
import { context } from '#lib/server/web.ts';
import { exportCsv } from '#lib/server/features.ts';
import type { RequestHandler } from './$types';
export const GET: RequestHandler = (e) => {
	const c = context(e);
	if (!['owner', 'admin', 'staff'].includes(c.role)) error(403);
	return new Response(exportCsv(c), { headers: { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="members.csv"' } });
};
