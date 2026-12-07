import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

/**
 * L'Illustration d'une Fiche, après le contrôle de Visibilité par la porte : une Fiche
 * invisible, inexistante ou sans Illustration et une adresse périmée donnent la même 404.
 * L'adresse change avec l'Illustration et avec la Visibilité : le navigateur peut la
 * garder longtemps, mais lui seul (`private`), jamais un cache partagé.
 */
export const GET: RequestHandler = ({ locals, params }) => {
	const file = gateway.openIllustration(requireAccount(locals), params.worldId, params.entryId, params.address);
	if (!file) error(404, 'Introuvable');
	return new Response(file, {
		headers: {
			'content-type': 'image/webp',
			'cache-control': 'private, max-age=31536000, immutable',
			'x-content-type-options': 'nosniff'
		}
	});
};
