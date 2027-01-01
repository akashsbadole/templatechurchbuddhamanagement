import nodemailer from 'nodemailer';
import { z } from 'zod';
import { db, audit, type Ctx } from './tenant.ts';
import { seal, open } from './secret.ts';

const need = (c: Ctx) => { if (!['owner', 'admin', 'treasurer'].includes(c.role)) throw new Error('Not allowed'); };
const Meta = z.object({ donor: z.string().trim().min(1).max(100), email: z.email(), year: z.string().regex(/^20\d\d-\d\d$/) });

/** Stores a certificate PDF that the institution downloaded from the income tax portal. It is never generated here. */
export function addCertificate(c: Ctx, input: unknown, pdf: Buffer) {
	need(c);
	const m = Meta.parse(input);
	// Certificates show the donor's PAN, so they are only stored encrypted.
	if (!process.env.DATA_KEY) throw new Error('Set DATA_KEY first');
	if (pdf.length > 400_000 || pdf.subarray(0, 5).toString() !== '%PDF-') throw new Error('Upload a PDF under 400 KB');
	db.prepare('INSERT INTO certificates(org_id,donor,email,year,pdf) VALUES(?,?,?,?,?)').run(c.orgId, m.donor, m.email, m.year, seal(pdf.toString('base64')));
	audit(c, 'certificate.add', { year: m.year });
}
export function listCertificates(c: Ctx) {
	need(c);
	return db.prepare('SELECT id,donor,email,year,sent_at FROM certificates WHERE org_id=? ORDER BY id DESC').all(c.orgId).map((r) => ({ ...r })) as { id: number; donor: string; email: string; year: string; sent_at: string | null }[];
}
export function getCertificate(c: Ctx, id: number) {
	need(c);
	const r = db.prepare('SELECT donor,email,year,pdf FROM certificates WHERE org_id=? AND id=?').get(c.orgId, id) as { donor: string; email: string; year: string; pdf: string } | undefined;
	if (!r) throw new Error('Not found');
	return { ...r, file: Buffer.from(open(r.pdf), 'base64') };
}
export function removeCertificate(c: Ctx, id: number) {
	need(c);
	db.prepare('DELETE FROM certificates WHERE org_id=? AND id=?').run(c.orgId, id);
	audit(c, 'certificate.delete', { id });
}
export async function sendCertificate(c: Ctx, id: number) {
	const r = getCertificate(c, id);
	if (!process.env.SMTP_URL) throw new Error('Email is not configured');
	await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: r.email, subject: `Your donation certificate, ${r.year}`,
		text: `Dear ${r.donor},\nYour donation certificate for ${r.year} is attached.`, attachments: [{ filename: `donation-certificate-${r.year}.pdf`, content: r.file, contentType: 'application/pdf' }] });
	db.prepare("UPDATE certificates SET sent_at=date('now') WHERE org_id=? AND id=?").run(c.orgId, id);
	audit(c, 'certificate.send', { id });
}
