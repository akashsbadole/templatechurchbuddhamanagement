import { defineConfig } from '@playwright/test';
const executablePath = process.env.PW_CHROMIUM;
const size = { width: 1280, height: 720 };
export default defineConfig({
	testDir: '.', timeout: 180_000, outputDir: '../demo-output',
	use: { baseURL: 'http://localhost:3200', viewport: size, video: { mode: 'on', size }, launchOptions: { slowMo: 250, ...(executablePath ? { executablePath } : {}) } },
	webServer: { command: 'npm run build && node build', cwd: '..', url: 'http://localhost:3200', env: { PORT: '3200', ORIGIN: 'http://localhost:3200', DB_PATH: ':memory:', DATA_KEY: 'demo-only-key' } }
});
