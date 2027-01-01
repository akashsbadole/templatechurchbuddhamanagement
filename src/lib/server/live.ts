import { z } from 'zod';
import { db, audit, type Ctx } from './tenant.ts';

/** Accepts any usual YouTube link, a video ID, or a channel ID (UC…) / channel link. */
export function youtube(input: string): { video?: string; channel?: string } | null {
	const s = input.trim();
	const channel = s.match(/^(?:https:\/\/(?:www\.)?youtube\.com\/channel\/)?(UC[\w-]{22})\/?$/)?.[1];
	if (channel) return { channel };
	const video = s.match(/^(?:(?:https:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?v=|live\/|shorts\/|embed\/)|youtu\.be\/))?([\w-]{11})(?:[?&][^\s"<>]*)?$/)?.[1];
	return video ? { video } : null;
}
const editor = (c: Ctx) => { if (!['owner', 'admin', 'staff'].includes(c.role)) throw new Error('Not allowed'); };
const title = z.string().trim().max(120);

export function saveLive(c: Ctx, f: Record<string, string>) {
	editor(c);
	if (!youtube(f.source ?? '')) throw new Error('Paste a YouTube link or channel ID');
	const starts = z.union([z.literal(''), z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)]).parse(f.starts ?? '');
	db.prepare('INSERT OR REPLACE INTO live VALUES(?,?,?,?,?)').run(c.orgId, f.source.trim(), title.parse(f.title ?? ''), starts, f.chat ? 1 : 0);
	audit(c, 'live.save', {});
}
export function stopLive(c: Ctx) { editor(c); db.prepare('DELETE FROM live WHERE org_id=?').run(c.orgId); audit(c, 'live.stop', {}); }
export function addVideo(c: Ctx, f: Record<string, string>) {
	editor(c);
	const video = youtube(f.link ?? '')?.video;
	if (!video) throw new Error('Paste a YouTube video link');
	db.prepare('INSERT OR REPLACE INTO videos(org_id,video,title) VALUES(?,?,?)').run(c.orgId, video, title.min(1).parse(f.title));
	audit(c, 'video.add', {});
}
export function removeVideo(c: Ctx, id: number) { editor(c); db.prepare('DELETE FROM videos WHERE org_id=? AND id=?').run(c.orgId, id); audit(c, 'video.remove', { id }); }

export function liveFor(slug: string) {
	const org = db.prepare('SELECT o.id, s.video old FROM organizations o LEFT JOIN settings s ON s.org_id=o.id WHERE o.slug=?').get(slug) as { id: number; old: string | null };
	const row = db.prepare('SELECT source,title,starts,chat FROM live WHERE org_id=?').get(org.id) as { source: string; title: string; starts: string; chat: number } | undefined;
	// A video saved before this screen existed keeps playing until a new one is saved.
	const live = row ? { ...row, ...youtube(row.source) } : org.old ? { source: org.old, title: '', starts: '', chat: 0, video: org.old } : null;
	const videos = db.prepare('SELECT id,video,title FROM videos WHERE org_id=? ORDER BY id DESC LIMIT 6').all(org.id).map((v) => ({ id: Number(v.id), video: String(v.video), title: String(v.title) }));
	return { live, videos };
}
export const acceptTerms = (userId: number) => db.prepare('INSERT OR REPLACE INTO terms_accepted(user_id,version) VALUES(?,?)').run(userId, '2026-12');
