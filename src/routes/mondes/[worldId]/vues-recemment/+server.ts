import { error, json } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { recentEntriesKept } from '#lib/recent-entries.ts';
import type { RequestHandler } from './$types';

/** Les Fiches vues récemment (`?id=…&id=…`) que le lecteur voit encore, dans l'ordre. */
export const GET: RequestHandler = ({ locals, params, url }) => {
	const ids = url.searchParams.getAll('id').slice(0, recentEntriesKept);
	const entries = gateway.findEntries(requireAccount(locals), params.worldId, ids);
	if (!entries) error(404, 'Introuvable');
	return json(entries, { headers: { 'cache-control': 'private, no-store' } });
};
