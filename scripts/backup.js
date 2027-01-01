// Safe to run while the app is live. Usage: node scripts/backup.js
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
mkdirSync('backups', { recursive: true });
const file = `backups/${new Date().toISOString().replace(/[:.]/g, '-')}.db`;
new DatabaseSync(process.env.DB_PATH || 'sanctum.db').prepare('VACUUM INTO ?').run(file);
console.log(file);
