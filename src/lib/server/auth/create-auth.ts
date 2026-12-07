import type { BetterAuthPlugin } from 'better-auth';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Db } from '../db/open-database.ts';
import { testLogin } from './test-login.ts';

export interface AuthOptions {
	db: Db;
	/** L'`ORIGIN` de l'application. */
	origin: string;
	secret: string;
	/** La variable `TEST_LOGIN` est posée ; la connexion de test exige en plus d'être en local. */
	testLoginEnabled: boolean;
	/** Plugins propres à l'environnement d'exécution (cookies SvelteKit), toujours en dernier. */
	runtimePlugins?: BetterAuthPlugin[];
}

export function createAuth({ db, origin, secret, testLoginEnabled, runtimePlugins = [] }: AuthOptions) {
	return betterAuth({
		baseURL: origin,
		secret,
		database: drizzleAdapter(db, { provider: 'sqlite' }),
		plugins: [testLogin({ enabled: testLoginEnabled, origin }), ...runtimePlugins]
	});
}

export type Auth = ReturnType<typeof createAuth>;
