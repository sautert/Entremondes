import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import * as z from 'zod';

/**
 * Les personnes fictives de la connexion de test, et des tests : Léa, Tom, Sam,
 * et Camille, qui tient le rôle de MJ dans les scénarios.
 */
export const testPersonas = {
	lea: { name: 'Léa', email: 'lea@entremondes.test' },
	tom: { name: 'Tom', email: 'tom@entremondes.test' },
	sam: { name: 'Sam', email: 'sam@entremondes.test' },
	camille: { name: 'Camille', email: 'camille@entremondes.test' }
} as const;

export type TestPersona = keyof typeof testPersonas;

export function isTestPersona(value: unknown): value is TestPersona {
	return typeof value === 'string' && Object.hasOwn(testPersonas, value);
}

const loopbackHostnames = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

function isLoopbackHostname(hostname: string) {
	return loopbackHostnames.has(hostname) || hostname.endsWith('.localhost');
}

/** `true` si l'application est configurée pour être jointe en local (son `ORIGIN`). */
export function isLocalOrigin(origin: string) {
	try {
		return isLoopbackHostname(new URL(origin).hostname);
	} catch {
		return false;
	}
}

/**
 * `true` si la requête vient d'un navigateur qui a appelé l'application en local :
 * l'en-tête `Host` désigne la machine elle-même et aucun proxy (Funnel, tunnel)
 * n'a ajouté ses en-têtes.
 */
export function isLocalRequest(headers: Headers) {
	const host = headers.get('host');
	if (!host) return false;
	for (const name of headers.keys()) {
		if (name.startsWith('x-forwarded-') || name.startsWith('tailscale-') || name === 'forwarded') {
			return false;
		}
	}
	try {
		return isLoopbackHostname(new URL(`http://${host}`).hostname);
	} catch {
		return false;
	}
}

export interface TestLoginConfig {
	/** La variable d'environnement `TEST_LOGIN` est posée. */
	enabled: boolean;
	/** L'`ORIGIN` de l'application. */
	origin: string;
}

/**
 * La connexion de test n'existe que si la variable l'active **et** que l'application
 * tourne en local : son `ORIGIN` et la requête désignent la machine elle-même.
 */
export function isTestLoginAvailable(config: TestLoginConfig, headers?: Headers) {
	if (!config.enabled || !isLocalOrigin(config.origin)) return false;
	return headers === undefined || isLocalRequest(headers);
}

/**
 * Plugin Better Auth de la connexion de test : `POST /test-login/sign-in` avec
 * `{ persona }` ouvre une session sous une personne fictive (créée au besoin).
 * Hors local, il répond comme une adresse qui n'existe pas.
 */
export function testLogin(config: TestLoginConfig) {
	return {
		id: 'test-login',
		endpoints: {
			signInTestPersona: createAuthEndpoint(
				'/test-login/sign-in',
				{ method: 'POST', body: z.object({ persona: z.string() }) },
				async (ctx) => {
					if (!ctx.headers || !isTestLoginAvailable(config, ctx.headers)) {
						throw new APIError('NOT_FOUND');
					}
					const { persona } = ctx.body;
					if (!isTestPersona(persona)) throw new APIError('BAD_REQUEST');

					const { name, email } = testPersonas[persona];
					const adapter = ctx.context.internalAdapter;
					const user =
						(await adapter.findUserByEmail(email))?.user ??
						(await adapter.createUser({ name, email, emailVerified: true }, { method: 'test-login' }));
					const session = await adapter.createSession(user.id);
					await setSessionCookie(ctx, { session, user });
					return ctx.json({ user: { id: user.id, name: user.name } });
				}
			)
		}
	} satisfies BetterAuthPlugin;
}
