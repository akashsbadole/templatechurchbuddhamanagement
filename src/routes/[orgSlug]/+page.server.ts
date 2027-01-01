import { error } from '@sveltejs/kit';
import { orgBySlug, authorize } from '#lib/server/tenant.ts';
import { stripeUrl } from '#lib/server/more.ts';
import { publicInfo } from '#lib/server/extra.ts';
import { campaigns } from '#lib/server/operations.ts';
import { liveFor } from '#lib/server/live.ts';
import { Config } from '#lib/config.ts';
import type { PageServerLoad } from './$types';
export const load: PageServerLoad = ({ params, url, locals }) => {
	const org = orgBySlug(params.orgSlug);
	if (!org) error(404);
	const draft = url.searchParams.get('preview') === 'draft';
	if (draft && !authorize(locals.userId, org.slug, ['owner', 'admin'])) error(403);
	return { ...liveFor(org.slug), campaigns: campaigns(org.slug), stripeUrl: stripeUrl(org.slug), ...publicInfo(org.slug), name: org.name, kind: org.institution_type, config: Config.parse(JSON.parse(draft ? org.draft_config : org.published_config)) };
};
