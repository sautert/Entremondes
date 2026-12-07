import type { BetterAuthPlugin } from 'better-auth';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getOAuthState } from 'better-auth/api';
import type { Db } from '../db/open-database.ts';
import { testLogin } from './test-login.ts';

export interface DiscordCredentials {
	clientId: string;
	clientSecret: string;
}

export interface AuthOptions {
	db: Db;
	/** L'`ORIGIN` de l'application ; l'URL de redirection Discord en découle. */
	origin: string;
	secret: string;
	/** La variable `TEST_LOGIN` est posée ; la connexion de test exige en plus d'être en local. */
	testLoginEnabled: boolean;
	/** Les identifiants de l'application Discord ; sans eux, pas de connexion Discord. */
	discord?: DiscordCredentials;
	/** L'Invitation mène à un Monde (la porte en décide). */
	isValidInvite: (inviteToken: string) => boolean;
	/** Plugins propres à l'environnement d'exécution (cookies SvelteKit), toujours en dernier. */
	runtimePlugins?: BetterAuthPlugin[];
}

/** Le refus d'ouvrir un compte sans Invitation, tel que la page de connexion le reçoit. */
export const invitationRequired = 'invitation_required';

export function createAuth({
	db,
	origin,
	secret,
	testLoginEnabled,
	discord,
	isValidInvite,
	runtimePlugins = []
}: AuthOptions) {
	return betterAuth({
		baseURL: origin,
		secret,
		database: drizzleAdapter(db, { provider: 'sqlite' }),
		// On reste connecté d'une séance à l'autre : un mois, prolongé chaque jour d'usage.
		session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
		socialProviders: discord
			? {
					discord: {
						...discord,
						// Le nom et l'avatar suffisent : pas d'e-mail, que Discord n'a d'ailleurs pas
						// pour les comptes créés par téléphone. Better Auth en exige un : une adresse
						// inexistante (.invalid) tirée de l'identifiant Discord en tient lieu.
						disableDefaultScope: true,
						scope: ['identify'],
						// Le nom d'affichage et l'avatar Discord sont repris à chaque connexion.
						overrideUserInfoOnSignIn: true,
						mapProfileToUser: (profile) => ({
							email: `${profile.id}@discord.invalid`,
							emailVerified: false
						})
					}
				}
			: {},
		user: {
			/**
			 * Le hook qui garde l'entrée : on n'ouvre un compte qu'avec une Invitation valide,
			 * déposée dans l'état OAuth avant le passage par Discord, sauf pour la toute
			 * première personne. Les personnes fictives de la connexion de test, qui n'existe
			 * qu'en local, n'en ont pas besoin.
			 */
			async validateUserInfo({ source }, ctx) {
				if (source.action !== 'create-user' || source.method === 'test-login') return;
				const discordAccounts = await ctx.context.adapter.count({
					model: 'account',
					where: [{ field: 'providerId', value: 'discord' }]
				});
				if (discordAccounts === 0) return;
				const invitation = (await getOAuthState())?.invitation;
				if (typeof invitation === 'string' && isValidInvite(invitation)) return;
				return { error: invitationRequired };
			}
		},
		plugins: [testLogin({ enabled: testLoginEnabled, origin }), ...runtimePlugins]
	});
}
