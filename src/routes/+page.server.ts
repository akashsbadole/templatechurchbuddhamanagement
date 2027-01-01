import { fail, redirect } from '@sveltejs/kit';
import { signup, login, Signup } from '#lib/server/tenant.ts';
import { userFor, logout } from '#lib/server/tenant.ts';
import { sendVerification } from '#lib/server/more.ts';
import { acceptTerms } from '#lib/server/live.ts';
import type { Actions } from './$types';
const cookie = { path: '/', sameSite: 'lax', maxAge: 604800 } as const;
export const actions: Actions = {
	signup: async ({ request, cookies }) => {
		const fields = Object.fromEntries(await request.formData());
		if (process.env.SIGNUP_CODE && fields.code !== process.env.SIGNUP_CODE) return fail(403, { message: 'A valid invite code is required' });
		if (fields.accept !== 'on') return fail(400, { message: 'Please accept the Terms and Privacy Policy' });
		const parsed = Signup.safeParse(fields);
		if (!parsed.success) return fail(400, { message: `Check the ${String(parsed.error.issues[0].path[0])} field` });
		try {
			const token = signup(parsed.data);
			cookies.set('sid', token, cookie);
			sendVerification(userFor(token)!);
			acceptTerms(userFor(token)!);
		}
		catch { return fail(400, { message: 'That address or email is already in use' }); }
		redirect(303, `/${parsed.data.slug}/studio/template`);
	},
	logout: ({ cookies }) => {
		logout(cookies.get('sid') ?? '');
		cookies.delete('sid', { path: '/' });
		redirect(303, '/');
	},
	login: async ({ request, cookies }) => {
		const f = await request.formData();
		try { cookies.set('sid', login(String(f.get('email')), String(f.get('password'))), cookie); }
		catch { return fail(400, { message: 'Wrong email or password' }); }
		redirect(303, `/${String(f.get('slug')).replace(/[^a-z0-9-]/g, '')}/members`);
	}
};
