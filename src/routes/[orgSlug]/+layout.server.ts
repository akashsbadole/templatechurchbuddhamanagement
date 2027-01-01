import { orgBySlug, authorize } from '#lib/server/tenant.ts';
import type { LayoutServerLoad } from './$types';
export const load: LayoutServerLoad = ({ params, locals }) => ({
	kind: orgBySlug(params.orgSlug)?.institution_type ?? 'custom',
	viewer: authorize(locals.userId, params.orgSlug, ['owner', 'admin', 'treasurer', 'staff', 'member'])?.role
});
