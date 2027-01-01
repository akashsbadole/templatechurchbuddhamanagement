import { error, fail } from '@sveltejs/kit';
import { orgBySlug, authorize, saveDraft, publish, rollback } from '#lib/server/tenant.ts';
import { Config } from '#lib/config.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

const editor = ({ locals, params }: Pick<RequestEvent, 'locals' | 'params'>) =>
	authorize(locals.userId, params.orgSlug, ['owner', 'admin']) ?? error(403);

export const load: PageServerLoad = (event) => {
	editor(event);
	const org = orgBySlug(event.params.orgSlug)!;
	return { name: org.name, slug: org.slug, kind: org.institution_type, draft: Config.parse(JSON.parse(org.draft_config)) };
};
const run = (publishAfter: boolean) => async (event: RequestEvent) => {
	const ctx = editor(event);
	try {
		saveDraft(ctx, JSON.parse(String((await event.request.formData()).get('config'))));
	} catch {
		return fail(400, { message: 'Some settings are invalid' });
	}
	if (publishAfter) publish(ctx);
	return { message: publishAfter ? 'Published' : 'Draft saved' };
};
export const actions: Actions = {
	save: run(false),
	publish: run(true),
	rollback: (event) => {
		const ctx = editor(event);
		try { rollback(ctx); } catch { return fail(400, { message: 'Nothing to roll back to' }); }
		return { message: 'Rolled back' };
	}
};
