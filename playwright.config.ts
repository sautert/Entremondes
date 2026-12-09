import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const port = 4173;
const origin = `http://localhost:${port}`;

// Navigateurs : `npx playwright install chromium`. Là où il ne tourne pas (Alpine, musl), on prend
// le Chromium du système : PLAYWRIGHT_CHROMIUM s'il est donné, sinon /usr/bin/chromium s'il existe.
const systemChromium = !process.env.CI && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	// Sur le PC, au-delà de 2 navigateurs en parallèle, des parcours expirent sous la charge.
	workers: process.env.CI ? undefined : 2,
	// Un parcours qui ne passe qu'au second essai est signalé « flaky » au lieu d'échouer.
	retries: 1,
	use: {
		baseURL: origin,
		launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM || systemChromium }
	},
	webServer: {
		// Une base neuve à chaque lancement, migrée au démarrage, avec la connexion de test.
		command:
			'rm -rf test-results/e2e.db* test-results/e2e-illustrations && mkdir -p test-results && npm run build && node build',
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
