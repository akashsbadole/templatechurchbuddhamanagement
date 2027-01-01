import { z } from 'zod';

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const Config = z.object({
	theme: z.object({ primary: color, background: color, text: color, font: z.enum(['serif', 'sans-serif']), radius: z.number().int().min(0).max(32) }),
	sections: z.array(z.object({ type: z.enum(['hero', 'text', 'giving', 'schedule']), title: z.string().max(100), body: z.string().max(1000) })).max(12),
	modules: z.object({ members: z.boolean(), bookings: z.boolean(), donations: z.boolean() })
});
export type Config = z.infer<typeof Config>;
export type Kind = 'church' | 'temple' | 'vihar' | 'custom';

export const terms = (kind: Kind) => ({
	church: { schedule: 'Services', giving: 'Giving', member: 'Member' },
	temple: { schedule: 'Seva and Darshan', giving: 'Donations', member: 'Devotee' },
	vihar: { schedule: 'Vandana and Dhamma Programmes', giving: 'Dana', member: 'Upasaka/Upasika' },
	custom: { schedule: 'Events', giving: 'Contributions', member: 'Member' }
})[kind];

const make = (primary: string, background: string, text: string, font: Config['theme']['font'], radius: number, hero: string): Config => ({
	theme: { primary, background, text, font, radius },
	sections: [
		{ type: 'hero', title: hero, body: 'Everyone is welcome.' },
		{ type: 'schedule', title: '', body: 'Add your timings here.' },
		{ type: 'giving', title: '', body: 'Support our community.' }
	],
	modules: { members: true, bookings: true, donations: true }
});
export const presets: Record<string, Config> = {
	'Chapel': make('#1e3a5f', '#f8fafc', '#0f172a', 'serif', 4, 'Welcome to our church'),
	'Modern Church': make('#6d28d9', '#ffffff', '#1f2937', 'sans-serif', 16, 'Come as you are'),
	'Saffron': make('#c2410c', '#fff7ed', '#431407', 'serif', 12, 'Welcome, devotees'),
	'Dhamma': make('#1d4ed8', '#f8fafc', '#172554', 'serif', 12, 'Namo Buddhaya'),
	'Bodhi': make('#166534', '#f7fee7', '#14281a', 'sans-serif', 20, 'Welcome to our Buddha Vihar'),
	'Lotus': make('#9d174d', '#fdf2f8', '#3b0a24', 'sans-serif', 24, 'Darshan for all')
};
