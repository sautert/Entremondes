import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

/** Le lien complet de l'Invitation, sur l'adresse publique de l'application. */
function invitationLink(appUrl: URL, token: string) {
	return new URL(`/invitation/${token}`, appUrl.origin).href;
}

export const load: PageServerLoad = ({ locals, params, url }) => {
	const token = gateway.viewInvite(requireAccount(locals), params.worldId);
	return { inviteUrl: token ? invitationLink(url, token) : null };
};

export const actions: Actions = {
	replaceInvite: ({ locals, params }) => {
		if (!gateway.replaceInvite(requireAccount(locals), params.worldId)) error(404, 'Introuvable');
	}
};
