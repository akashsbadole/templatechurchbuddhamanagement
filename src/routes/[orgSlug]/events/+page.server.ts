import { error } from '@sveltejs/kit';
import { orgBySlug } from '#lib/server/tenant.ts';
import QRCode from 'qrcode';
import { context, handle } from '#lib/server/web.ts';
import { events, myBookings, addEvent, skipDate, assign, book, checkIn } from '#lib/server/features.ts';
import { cancelBooking } from '#lib/server/extra.ts';
import { directory } from '#lib/server/members.ts';
import type { Actions, PageServerLoad } from './$types';
export const load: PageServerLoad = async (e) => {
	const c = context(e);
	if (!JSON.parse(orgBySlug(e.params.orgSlug)!.published_config).modules.bookings) error(404, 'Bookings are switched off');
	const staff = ['owner', 'admin', 'staff'].includes(c.role);
	const passes = await Promise.all(myBookings(c).map(async (b) => ({ ...b, qr: await QRCode.toDataURL(b.qr_token) })));
	return { slug: e.params.orgSlug, staff, events: events(c), passes, members: staff ? directory(c) : [] };
};
export const actions: Actions = {
	add: handle((c, f) => addEvent(c, f)),
	skip: handle((c, f) => skipDate(c, Number(f.id), f.date)),
	assign: handle((c, f) => assign(c, Number(f.id), Number(f.member), f.duty)),
	cancel: handle((c, f) => cancelBooking(c, f.token)),
	book: handle((c, f) => book(c, Number(f.id), f.date)),
	checkin: handle((c, f) => checkIn(c, f.token))
};
