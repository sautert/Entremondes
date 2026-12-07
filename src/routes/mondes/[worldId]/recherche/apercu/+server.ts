import { error, json } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { dropdownSize, type SearchResults } from '#lib/search.ts';
import type { RequestHandler } from './$types';

/** Les premiers résultats d'une recherche, pour la liste déroulante de l'en-tête. */
export const GET: RequestHandler = ({ locals, params, url }) => {
	const account = requireAccount(locals);
	const results = gateway.search(account, params.worldId, url.searchParams.get('q') ?? '', { limit: dropdownSize });
	if (!results) error(404, 'Introuvable');
	const preview: SearchResults<string> = {
		total: results.total,
		hits: results.hits.map((hit) => (hit.type === 'note' ? { ...hit, createdAt: hit.createdAt.toISOString() } : hit))
	};
	return json(preview, { headers: { 'cache-control': 'private, no-store' } });
};
