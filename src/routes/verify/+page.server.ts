import { fail } from '@sveltejs/kit';
import { verify, sendVerification } from '#lib/server/more.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ url }) => ({ token: url.searchParams.get('token') });
export const actions: Actions = {
	// A button press, so that mail scanners opening the link cannot use it up.
	confirm: async ({ request }) => {
		try { verify(String((await request.formData()).get('token'))); }
		catch { return fail(400, { message: 'Link expired' }); }
		return { message: 'Email verified' };
	},
	resend: ({ locals }) => {
		if (!locals.userId) return fail(401, { message: 'Log in first' });
		sendVerification(locals.userId);
		return { message: process.env.SMTP_URL ? 'Check your email' : 'Email is not configured' };
	}
};
