import type { Handle } from '@sveltejs/kit/hooks';
import { userFor } from '#lib/server/tenant.ts';
const hits = new Map<string, { n: number; until: number }>();
export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get('sid');
	event.locals.userId = token ? userFor(token) : undefined;
	if (event.request.method === 'POST' && (event.url.pathname === '/' || event.url.pathname === '/reset')) {
		const ip = event.getClientAddress(), now = Date.now(), h = hits.get(ip);
		const next = h && h.until > now ? { n: h.n + 1, until: h.until } : { n: 1, until: now + 60_000 };
		hits.set(ip, next);
		if (next.n > Number(process.env.RATE_LIMIT || 20)) return new Response('Too many requests', { status: 429 });
	}
	const res = await resolve(event);
	res.headers.set('x-content-type-options', 'nosniff');
	res.headers.set('x-frame-options', 'DENY');
	res.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	res.headers.set('permissions-policy', 'camera=(self), microphone=(), geolocation=()');
	res.headers.set('strict-transport-security', 'max-age=31536000');
	if (event.locals.userId) res.headers.set('cache-control', 'private, no-store');
	return res;
};
