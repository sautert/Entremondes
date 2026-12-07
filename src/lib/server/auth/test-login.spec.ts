import { describe, expect, it } from 'vitest';
import { openDatabase } from '../db/open-database.ts';
import { createAuth } from './create-auth.ts';

const secret = 'secret-de-test-assez-long-pour-better-auth';

interface Setup {
	origin: string;
	testLoginEnabled: boolean;
}

interface IncomingRequest {
	host: string;
	clientAddress: string;
	headers?: Record<string, string>;
}

/** Ce que fait l'action de la page de connexion : appeler la connexion de test côté serveur. */
async function signInAs({ origin, testLoginEnabled }: Setup, request: IncomingRequest) {
	const auth = createAuth({
		db: openDatabase(':memory:'),
		origin,
		secret,
		testLoginEnabled,
		isValidInvite: () => false
	});
	return auth.api.signInTestPersona({
		body: { persona: 'lea', clientAddress: request.clientAddress },
		headers: new Headers({ host: request.host, ...request.headers }),
		asResponse: true
	});
}

const local = { origin: 'http://localhost:5173', testLoginEnabled: true };
const fromThisMachine = { host: 'localhost:5173', clientAddress: '127.0.0.1' };

describe('la connexion de test', () => {
	it("ouvre une session sous une personne fictive en local, quand la variable l'active", async () => {
		const response = await signInAs(local, fromThisMachine);

		expect(response.status).toBe(200);
		expect(response.headers.get('set-cookie')).toContain('session_token');
		expect(await response.json()).toMatchObject({ user: { name: 'Léa' } });
	});

	it("n'existe pas sans la variable, même en local", async () => {
		const response = await signInAs({ ...local, testLoginEnabled: false }, fromThisMachine);

		expect(response.status).toBe(404);
		expect(response.headers.get('set-cookie')).toBeNull();
	});

	it('est refusée hors local, même avec la variable posée', async () => {
		const response = await signInAs(
			{ origin: 'https://entremondes.tailnet.ts.net', testLoginEnabled: true },
			{ host: 'entremondes.tailnet.ts.net', clientAddress: '127.0.0.1' }
		);

		expect(response.status).toBe(404);
		expect(response.headers.get('set-cookie')).toBeNull();
	});

	it('est refusée en production, même si le proxy relaie la requête vers localhost', async () => {
		const response = await signInAs(
			{ origin: 'https://entremondes.tailnet.ts.net', testLoginEnabled: true },
			fromThisMachine
		);

		expect(response.status).toBe(404);
	});

	it("est refusée quand la requête arrive par l'adresse publique, même si ORIGIN est resté local", async () => {
		const response = await signInAs(local, {
			host: 'entremondes.tailnet.ts.net',
			clientAddress: '127.0.0.1'
		});

		expect(response.status).toBe(404);
	});

	it('est refusée quand un proxy (Funnel, tunnel) a relayé la requête vers la machine', async () => {
		const response = await signInAs(local, {
			...fromThisMachine,
			headers: { 'x-forwarded-for': '203.0.113.7' }
		});

		expect(response.status).toBe(404);
	});

	it("est refusée à une autre machine du réseau, même si elle se présente comme « localhost »", async () => {
		const response = await signInAs(local, { host: 'localhost:5173', clientAddress: '192.168.1.42' });

		expect(response.status).toBe(404);
	});

	it("n'a aucune adresse HTTP : seul le serveur peut l'appeler", async () => {
		const auth = createAuth({ db: openDatabase(':memory:'), secret, ...local, isValidInvite: () => false });

		const response = await auth.handler(
			new Request(`${local.origin}/api/auth/test-login/sign-in`, {
				method: 'POST',
				headers: { host: 'localhost:5173', origin: local.origin, 'content-type': 'application/json' },
				body: JSON.stringify({ persona: 'lea', clientAddress: '127.0.0.1' })
			})
		);

		expect(response.status).toBe(404);
		expect(response.headers.get('set-cookie')).toBeNull();
	});
});
