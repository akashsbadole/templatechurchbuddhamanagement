import { z } from 'zod';
import { db, audit, type Ctx } from './tenant.ts';
import { seal, open } from './secret.ts';
import { report } from './more.ts';

const Tax = z.object({ receipt: z.coerce.number().int(), pan: z.string().trim().toUpperCase().regex(/^[A-Z]{5}\d{4}[A-Z]$/), address: z.string().trim().min(5).max(300) });

export function saveDonorTax(c: Ctx, input: unknown) {
	if (!['owner', 'admin', 'treasurer'].includes(c.role)) throw new Error('Not allowed');
	if (!process.env.DATA_KEY) throw new Error('Set DATA_KEY first');
	const t = Tax.parse(input);
	if (!db.prepare('SELECT 1 FROM donations WHERE org_id=? AND receipt_no=?').get(c.orgId, t.receipt)) throw new Error('No such receipt');
	db.prepare('INSERT OR REPLACE INTO donor_tax VALUES(?,?,?,?)').run(c.orgId, t.receipt, seal(t.pan), seal(t.address));
	audit(c, 'donor.tax', { receipt: t.receipt }); // never log the PAN itself
}

/** Working sheet for one April to March year. It is not the official upload template. */
export function statementCsv(c: Ctx, startYear: number): string {
	const y = z.number().int().min(2000).max(2100).parse(startYear);
	const { donations } = report(c, `${y}-04-01`, `${y + 1}-03-31`); // report() also checks the role
	const cell = (v: string | number) => { const s = String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
	const rows = donations.filter((d) => d.amount_minor > d.refunded).map((d) => {
		const t = db.prepare('SELECT pan,address FROM donor_tax WHERE org_id=? AND receipt_no=?').get(c.orgId, d.receipt_no) as { pan: string; address: string } | undefined;
		return [d.receipt_no, d.donor, t ? open(t.pan) : '', t ? open(t.address) : '', d.fund, (d.amount_minor - d.refunded) / 100].map(cell).join(',');
	});
	audit(c, 'data.export', { kind: 'statement', year: y });
	return ['receipt,donor,pan,address,fund,amount', ...rows].join('\n');
}
