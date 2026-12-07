import { defineConfig } from '@playwright/test';

const port = 4173;
const origin = `http://localhost:${port}`;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	use: {
		baseURL: origin,
		// Navigateurs : `npx playwright install chromium`. Là où il ne tourne pas (Alpine, musl),
		// pointer PLAYWRIGHT_CHROMIUM vers un Chromium du système.
		launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM || undefined }
	},
	webServer: {
		// Une base neuve à chaque lancement, migrée au démarrage, avec la connexion de test.
		command: 'rm -rf test-results/e2e.db* test-results/e2e-illustrations && mkdir -p test-results && npm run build && node build',
		url: `${origin}/connexion`,
		reuseExistingServer: false,
		env: {
			PORT: String(port),
			ORIGIN: origin,
			DATABASE_URL: 'test-results/e2e.db',
			ILLUSTRATIONS_DIR: 'test-results/e2e-illustrations',
			BODY_SIZE_LIMIT: '20M',
			BETTER_AUTH_SECRET: 'secret-des-parcours-playwright-qui-ne-sert-qu-en-local',
			TEST_LOGIN: 'true',
			// Une application Discord fictive : les parcours interceptent discord.com.
			DISCORD_CLIENT_ID: 'application-discord-des-parcours',
			DISCORD_CLIENT_SECRET: 'secret-discord-des-parcours'
		}
	}
});
