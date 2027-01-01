import { defineConfig, devices } from '@playwright/test';
const executablePath = process.env.PW_CHROMIUM;
export default defineConfig({
	testDir: 'e2e', workers: 1,
	use: { baseURL: 'http://localhost:3100', launchOptions: executablePath ? { executablePath } : {} },
	projects: [{ name: 'desktop', use: devices['Desktop Chrome'] }, { name: 'mobile', use: devices['Pixel 7'] }],
	webServer: { command: 'npm run build && node build', url: 'http://localhost:3100', env: { PORT: '3100', ORIGIN: 'http://localhost:3100', DB_PATH: ':memory:', SMTP_URL: 'smtp://127.0.0.1:2525', MAIL_FROM: 'no-reply@example.com', RATE_LIMIT: '500', GA_ID: 'G-TEST123', PIXEL_ID: '123456' } }
});
