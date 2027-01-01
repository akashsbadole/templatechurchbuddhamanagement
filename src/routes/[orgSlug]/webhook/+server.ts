import { razorpayWebhook } from '#lib/server/extra.ts';
import type { RequestHandler } from './$types';
export const POST: RequestHandler = async ({ params, request }) =>
	new Response(null, { status: razorpayWebhook(params.orgSlug, await request.text(), request.headers.get('x-razorpay-signature') ?? '') });
