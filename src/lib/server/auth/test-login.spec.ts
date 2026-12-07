import { describe, expect, it } from 'vitest';
import { openDatabase } from '../db/open-database.ts';
import { createAuth } from './create-auth.ts';

const secret = 'secret-de-test-assez-long-pour-better-auth';

function signInAs(
	{ origin, testLoginEnabled }: { origin: string; testLoginEnabled: boolean },
	request: { host: string; headers?: Record<string, string> }
) {
	const auth = createAuth({ db: openDatabase(':memory:'), origin, secret, testLoginEnabled });
	return auth.handler(
		new Request(`${origin}/api/auth/test-login/sign-in`, {
			method: 'POST',
			headers: {
				host: request.host,
				origin,
				'content-type': 'application/json',
				...request.headers
			},
			body: JSON.stringify({ persona: 'lea' })
		})
	);
}

describe('la connexion de test', () => {
	it('ouvre une session sous une personne fictive en local, quand la variable l\'active', async () => {
		const response = await signInAs(
			{ origin: 'http://localhost:5173', testLoginEnabled: true },
			{ host: 'localhost:5173' }
		);

		expect(response.status).toBe(200);
		expect(response.headers.get('set-cookie')).toContain('session_token');
		expect(await response.json()).toMatchObject({ user: { name: 'Léa' } });
	});

	it("n'existe pas sans la variable, même en local", async () => {
		const response = await signInAs(
			{ origin: 'http://localhost:5173', testLoginEnabled: false },
			{ host: 'localhost:5173' }
		);

		expect(response.status).toBe(404);
		expect(response.headers.get('set-cookie')).toBeNull();
	});

	it("est refusée hors local, même avec la variable posée", async () => {
		const response = await signInAs(
			{ origin: 'https://entremondes.tailnet.ts.net', testLoginEnabled: true },
			{ host: 'entremondes.tailnet.ts.net' }
		);

		expect(response.status).toBe(404);
		expect(response.headers.get('set-cookie')).toBeNull();
	});

	it('est refusée en production, même si le proxy relaie la requête vers localhost', async () => {
		const response = await signInAs(
			{ origin: 'https://entremondes.tailnet.ts.net', testLoginEnabled: true },
			{ host: 'localhost:3000' }
		);

		expect(response.status).toBe(404);
	});

	it("est refusée quand la requête arrive par l'adresse publique, même si ORIGIN est resté local", async () => {
		const response = await signInAs(
			{ origin: 'http://localhost:3000', testLoginEnabled: true },
			{ host: 'entremondes.tailnet.ts.net' }
		);

		expect(response.status).toBe(404);
	});

	it('est refusée quand un proxy (Funnel, tunnel) a relayé la requête vers la machine', async () => {
		const response = await signInAs(
			{ origin: 'http://localhost:3000', testLoginEnabled: true },
			{ host: 'localhost:3000', headers: { 'x-forwarded-for': '203.0.113.7' } }
		);

		expect(response.status).toBe(404);
	});
});
