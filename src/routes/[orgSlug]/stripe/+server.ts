import { stripeWebhook } from '#lib/server/more.ts';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async ({ params, request }) =>
	new Response(null, { status: stripeWebhook(params.orgSlug, await request.text(), request.headers.get('stripe-signature') ?? '') });
