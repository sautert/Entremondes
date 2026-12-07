import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openDatabase } from '../db/open-database.ts';
import { temporaryIllustrationFolder } from '../testing/test-bed.ts';
import { createWorldGateway } from '../world-gateway.ts';
import { createAuth } from './create-auth.ts';

const origin = 'http://localhost:5173';
const secret = 'secret-de-test-assez-long-pour-better-auth';

interface DiscordProfile {
	id: string;
	username: string;
	global_name: string | null;
	avatar: string | null;
}

/**
 * Un faux Discord derrière `fetch` : le code d'autorisation désigne la personne qui
 * s'est connectée chez Discord, et son profil est celui du moment.
 */
function fakeDiscord() {
	const profiles = new Map<string, DiscordProfile>();
	vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
		const request = new Request(input, init);
		const url = new URL(request.url);
		if (url.href === 'https://discord.com/api/oauth2/token') {
			const code = new URLSearchParams(await request.text()).get('code') ?? '';
			return Response.json({
				access_token: `jeton-${code}`,
				token_type: 'Bearer',
				expires_in: 604800
			});
		}
		if (
			url.origin === 'https://discord.com' &&
			decodeURIComponent(url.pathname) === '/api/users/@me'
		) {
			const code = request.headers.get('authorization')?.replace('Bearer jeton-', '') ?? '';
			const profile = profiles.get(code);
			return profile ? Response.json(profile) : new Response(null, { status: 401 });
		}
		throw new Error(`Requête inattendue vers ${url.href}`);
	});
	return {
		/** La personne `code` a ce profil Discord (et peut le changer entre deux connexions). */
		person(code: string, profile: Omit<DiscordProfile, 'id'> & { id?: string }) {
			profiles.set(code, {
				id: profiles.get(code)?.id ?? `${profiles.size + 1}00000000000000000`,
				...profile
			});
		}
	};
}

function cookiesOf(response: Response) {
	return response.headers
		.getSetCookie()
		.map((cookie) => cookie.split(';')[0])
		.join('; ');
}

function setUp() {
	const db = openDatabase(':memory:');
	const gateway = createWorldGateway(db, temporaryIllustrationFolder());
	const auth = createAuth({
		db,
		origin,
		secret,
		testLoginEnabled: true,
		discord: {
			clientId: 'identifiant-discord',
			clientSecret: 'secret-discord'
		},
		isValidInvite: (token) => gateway.isValidInvite(token)
	});

	/**
	 * Le parcours du navigateur : la page de connexion part chez Discord (avec
	 * l'Invitation, s'il y en a une), la personne `code` s'y connecte et Discord
	 * renvoie vers l'adresse de retour d'Entremondes.
	 */
	async function signInWithDiscord(
		code: string,
		options: { invite?: string; returnTo?: string } = {}
	) {
		const started = await auth.api.signInSocial({
			body: {
				provider: 'discord',
				callbackURL: options.returnTo ?? '/',
				errorCallbackURL: '/connexion',
				additionalData: options.invite ? { invite: options.invite } : undefined
			},
			headers: new Headers({ host: 'localhost:5173' }),
			asResponse: true
		});
		const { url } = (await started.json()) as { url: string };
		const authorize = new URL(url);
		const back = new URL(authorize.searchParams.get('redirect_uri')!);
		back.searchParams.set('code', code);
		back.searchParams.set('state', authorize.searchParams.get('state')!);
		const response = await auth.handler(
			new Request(back, {
				headers: { host: 'localhost:5173', cookie: cookiesOf(started) }
			})
		);
		const session = await auth.api.getSession({
			headers: new Headers({ cookie: cookiesOf(response) })
		});
		return { authorize, location: response.headers.get('location'), session };
	}

	return { gateway, auth, signInWithDiscord };
}

let discord: ReturnType<typeof fakeDiscord>;
beforeEach(() => {
	discord = fakeDiscord();
	discord.person('camille', {
		username: 'camille',
		global_name: 'Camille',
		avatar: 'a1'
	});
	discord.person('lea', { username: 'lea', global_name: 'Léa', avatar: null });
});
afterEach(() => vi.unstubAllGlobals());

describe('la connexion Discord', () => {
	it('la toute première personne ouvre un compte sans Invitation', async () => {
		const { signInWithDiscord } = setUp();

		const { session, location } = await signInWithDiscord('camille');

		expect(session?.user.name).toBe('Camille');
		expect(location).toBe('/');
	});

	it("ensuite, refuse d'ouvrir un compte à qui n'a pas d'Invitation, sans ouvrir de session", async () => {
		const { signInWithDiscord } = setUp();
		await signInWithDiscord('camille');

		const { session, location } = await signInWithDiscord('lea');

		expect(session).toBeNull();
		const back = new URL(location!, origin);
		expect(back.pathname).toBe('/connexion');
		expect(back.searchParams.get('error')).toBe('invite_required');
	});

	it("l'Invitation déposée avant Discord survit à l'aller-retour : la personne invitée arrive dans le Monde pour choisir son Nom de Membre", async () => {
		const { gateway, signInWithDiscord } = setUp();
		const camille = (await signInWithDiscord('camille')).session!.user;
		const created = gateway.createWorld(camille, {
			name: 'La Marche Grise',
			memberName: 'Camille'
		});
		if ('problem' in created) throw new Error(created.problem);
		const invite = gateway.viewInvite(camille, created.id)!;

		const { session, location } = await signInWithDiscord('lea', {
			invite,
			returnTo: `/invitation/${invite}`
		});

		expect(location).toBe(`/invitation/${invite}`);
		expect(session?.user.name).toBe('Léa');
		expect(gateway.openInvite(session!.user, invite)).toEqual({
			worldId: created.id,
			worldName: 'La Marche Grise',
			alreadyMember: false
		});
	});

	it('refuse une Invitation inconnue ou remplacée', async () => {
		const { gateway, signInWithDiscord } = setUp();
		const camille = (await signInWithDiscord('camille')).session!.user;
		const created = gateway.createWorld(camille, {
			name: 'Brume',
			memberName: 'Camille'
		});
		if ('problem' in created) throw new Error(created.problem);
		const replaced = gateway.viewInvite(camille, created.id)!;
		gateway.replaceInvite(camille, created.id);

		for (const invite of ['inconnue', replaced]) {
			const { session, location } = await signInWithDiscord('lea', {
				invite
			});

			expect(session).toBeNull();
			expect(new URL(location!, origin).searchParams.get('error')).toBe('invite_required');
		}
	});

	it('une personne qui a déjà un compte se reconnecte sans Invitation', async () => {
		const { signInWithDiscord } = setUp();
		const first = await signInWithDiscord('camille');

		const again = await signInWithDiscord('camille');

		expect(again.session?.user.id).toBe(first.session?.user.id);
	});

	it("reprend le nom d'affichage et l'avatar Discord à chaque connexion", async () => {
		const { signInWithDiscord } = setUp();
		const first = (await signInWithDiscord('camille')).session!.user;
		expect(first.image).toBe('https://cdn.discordapp.com/avatars/100000000000000000/a1.png');

		discord.person('camille', {
			username: 'camille',
			global_name: 'Camille la Grise',
			avatar: 'b2'
		});
		const again = (await signInWithDiscord('camille')).session!.user;

		expect(again.name).toBe('Camille la Grise');
		expect(again.image).toBe('https://cdn.discordapp.com/avatars/100000000000000000/b2.png');
	});

	it("l'URL de redirection Discord découle de l'ORIGIN configuré", async () => {
		const { signInWithDiscord } = setUp();

		const { authorize } = await signInWithDiscord('camille');

		expect(authorize.searchParams.get('redirect_uri')).toBe(`${origin}/api/auth/callback/discord`);
		expect(authorize.searchParams.get('client_id')).toBe('identifiant-discord');
		expect(authorize.searchParams.get('scope')).toBe('identify');
	});

	it("on reste connecté d'une visite à l'autre, au moins un mois", async () => {
		const { signInWithDiscord } = setUp();

		const { session } = await signInWithDiscord('camille');

		const daysLeft = (session!.session.expiresAt.getTime() - Date.now()) / 86_400_000;
		expect(daysLeft).toBeGreaterThan(29);
	});

	it('les personnes fictives de la connexion de test ne comptent pas comme la première personne', async () => {
		const { auth, signInWithDiscord } = setUp();
		await auth.api.signInTestPersona({
			body: { persona: 'tom', clientAddress: '127.0.0.1' },
			headers: new Headers({ host: 'localhost:5173' })
		});

		const { session } = await signInWithDiscord('camille');

		expect(session?.user.name).toBe('Camille');
	});
});
