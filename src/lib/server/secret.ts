import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
const key = () => (process.env.DATA_KEY ? createHash('sha256').update(process.env.DATA_KEY).digest() : null);
export function seal(text: string): string {
	const k = key();
	if (!k || !text) return text;
	const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv);
	const data = Buffer.concat([c.update(text, 'utf8'), c.final()]);
	return 'enc:' + Buffer.concat([iv, c.getAuthTag(), data]).toString('base64');
}
export function open(stored: string): string {
	if (!stored.startsWith('enc:')) return stored;
	const raw = Buffer.from(stored.slice(4), 'base64');
	const d = createDecipheriv('aes-256-gcm', key()!, raw.subarray(0, 12), { authTagLength: 16 });
	d.setAuthTag(raw.subarray(12, 28));
	return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
}
