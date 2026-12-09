import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

/**
 * L'Illustration d'une Version de l'historique, après le contrôle de la porte : une Version
 * hors de l'historique du lecteur ou sans Illustration donne la même 404. Une Version ne
 * change jamais, mais la Visibilité d'aujourd'hui peut se resserrer : le navigateur la
 * redemande à chaque fois, et lui seul la garde (`private`).
 */
export const GET: RequestHandler = ({ locals, params }) => {
	const file = gateway.openRevisionIllustration(
		requireAccount(locals),
		params.worldId,
		params.entryId,
		params.revisionId
	);
	if (!file) error(404, 'Introuvable');
	return new Response(file, {
		headers: {
			'content-type': 'image/webp',
			'cache-control': 'private, no-cache',
			'x-content-type-options': 'nosniff'
		}
	});
};
