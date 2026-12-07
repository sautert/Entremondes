import { error, redirect } from '@sveltejs/kit';
import { invitationRequired } from '#lib/server/auth/create-auth.ts';
import { isTestLoginAvailable, isTestPersona, testPersonas } from '#lib/server/auth/test-login.ts';
import { auth, discordLoginEnabled, testLoginConfig } from '#lib/server/app.ts';
import { safeReturnPath } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

/** Le jeton de l'Invitation vers laquelle la connexion ramène, s'il y en a une. */
function invitationIn(returnTo: string) {
	return /^\/invitation\/([^/?#]+)$/.exec(returnTo)?.[1];
}

export const load: PageServerLoad = ({ request, locals, url, getClientAddress }) => {
	const available = isTestLoginAvailable(testLoginConfig, {
		headers: request.headers,
		clientAddress: getClientAddress()
	});
	const refusal = url.searchParams.get('error');
	return {
		currentName: locals.user?.name ?? null,
		returnTo: safeReturnPath(url.searchParams.get('suite')),
		discord: discordLoginEnabled,
		refusal: refusal === null ? null : refusal === invitationRequired ? 'invitation' : 'other',
		testPersonas: available
			? Object.entries(testPersonas).map(([key, { name }]) => ({ key, name }))
			: []
	};
};

export const actions: Actions = {
	/**
	 * Part chez Discord. L'Invitation de l'adresse de retour est déposée dans l'état
	 * OAuth : au retour, le hook de création de compte la retrouve.
	 */
	discord: async ({ request }) => {
		if (!discordLoginEnabled) error(404);
		const returnTo = safeReturnPath((await request.formData()).get('suite'));
		const invitation = invitationIn(returnTo);
		const { url } = await auth.api.signInSocial({
			body: {
				provider: 'discord',
				callbackURL: returnTo,
				errorCallbackURL: `/connexion?suite=${encodeURIComponent(returnTo)}`,
				additionalData: invitation ? { invitation } : undefined
			},
			headers: request.headers
		});
		if (!url) error(500);
		redirect(303, url, { external: ['https://discord.com'] });
	},

	test: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const persona = form.get('persona');
		if (!isTestPersona(persona)) error(400);
		await auth.api.signInTestPersona({
			body: { persona, clientAddress: getClientAddress() },
			headers: request.headers
		});
		redirect(303, safeReturnPath(form.get('suite')));
	},

	deconnexion: async ({ request }) => {
		await auth.api.signOut({ headers: request.headers });
		redirect(303, '/connexion');
	}
};
