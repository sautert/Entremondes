import { building } from '$app/env';
import { BETTER_AUTH_SECRET, DATABASE_URL, ORIGIN, TEST_LOGIN } from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { createAuth } from './auth/create-auth.ts';
import { openDatabase } from './db/open-database.ts';
import { createWorldGateway } from './world-gateway.ts';

// Les seules instances de l'application. Les routes passent par `gateway` et `auth`,
// jamais par la base (ADR 0004). Pendant le build, SvelteKit exécute l'application pour
// l'analyser : elle ne doit pas toucher la vraie base.
const db = openDatabase(building ? ':memory:' : DATABASE_URL);

export const testLoginConfig = { enabled: TEST_LOGIN === true, origin: ORIGIN };

export const auth = createAuth({
	db,
	origin: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	testLoginEnabled: testLoginConfig.enabled,
	runtimePlugins: [sveltekitCookies(getRequestEvent)]
});

export const gateway = createWorldGateway(db);
