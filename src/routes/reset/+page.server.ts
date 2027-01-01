import { fail } from '@sveltejs/kit';
import nodemailer from 'nodemailer';
import { createReset, useReset } from '#lib/server/extra.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = ({ url, setHeaders }) => {
	setHeaders({ 'referrer-policy': 'no-referrer' });
	return { token: url.searchParams.get('token') };
};
export const actions: Actions = {
	send: async ({ request }) => {
		const email = String((await request.formData()).get('email'));
		const token = createReset(email);
		// The link uses ORIGIN, never the request's Host header. Not awaited, so timing does not reveal accounts.
		if (token && process.env.SMTP_URL) {
			nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: email, subject: 'Reset your password', text: `${process.env.ORIGIN}/reset?token=${token}` }).catch((e) => console.error('Mail failed', e.message));
		}
		return { message: 'If that account exists, a reset link has been emailed.' };
	},
	set: async ({ request }) => {
		const f = await request.formData();
		try { useReset(String(f.get('token')), String(f.get('password'))); }
		catch { return fail(400, { message: 'Link expired, or password shorter than 10 characters' }); }
		return { message: 'Password changed. You can log in now.' };
	}
};
