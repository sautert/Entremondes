import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

/** La page de résultats complète d'une recherche : son adresse porte ce qui a été tapé. */
export const load: PageServerLoad = ({ locals, params, url }) => {
	const account = requireAccount(locals);
	const query = url.searchParams.get('q') ?? '';
	const results = gateway.search(account, params.worldId, query);
	if (!results) error(404, 'Introuvable');
	return { query, results };
};
