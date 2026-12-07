import { building } from '$app/env';
import {
	BETTER_AUTH_SECRET,
	DATABASE_URL,
	DISCORD_CLIENT_ID,
	DISCORD_CLIENT_SECRET,
	ILLUSTRATIONS_DIR,
	ORIGIN,
	TEST_LOGIN
} from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth } from './auth/create-auth.ts';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase } from './db/open-database.ts';
import { illustrationFolder } from './illustrations.ts';
import { createWorldGateway } from './world-gateway.ts';

// Les seules instances de l'application. Les routes passent par `gateway` et `auth`,
// jamais par la base (ADR 0004). Pendant le build, SvelteKit exécute l'application pour
// l'analyser : elle ne doit toucher ni la vraie base, ni le vrai dossier des Illustrations.
const db = openDatabase(building ? ':memory:' : DATABASE_URL);
const illustrations = illustrationFolder(
	building ? mkdtempSync(join(tmpdir(), 'entremondes-build-')) : ILLUSTRATIONS_DIR
);

export const testLoginConfig = { enabled: TEST_LOGIN === true, origin: ORIGIN };

export const gateway = createWorldGateway(db, illustrations);

const discord =
	DISCORD_CLIENT_ID && DISCORD_CLIENT_SECRET
		? { clientId: DISCORD_CLIENT_ID, clientSecret: DISCORD_CLIENT_SECRET }
		: undefined;

/** La connexion Discord est configurée (identifiants de l'application Discord). */
export const discordLoginEnabled = !!discord;

export const auth = createAuth({
	db,
	origin: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	testLoginEnabled: testLoginConfig.enabled,
	discord,
	isValidInvite: gateway.isValidInvite,
	runtimePlugins: [sveltekitCookies(getRequestEvent)]
});
