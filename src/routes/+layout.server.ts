import type { LayoutServerLoad } from './$types';
const id = (v: string | undefined, rule: RegExp) => (v && rule.test(v) ? v : '');
export const load: LayoutServerLoad = () => ({
	ga: id(process.env.GA_ID, /^G-[A-Z0-9]+$/),
	pixel: id(process.env.PIXEL_ID, /^\d+$/),
	operator: { name: process.env.LEGAL_NAME || 'the operator of this service', email: process.env.LEGAL_EMAIL || '', address: process.env.LEGAL_ADDRESS || '', courts: process.env.LEGAL_COURTS || 'the place where the operator is established' }
});
