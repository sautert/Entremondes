import { error, json } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { RequestHandler } from './$types';

/** Les Fiches à proposer pour une Mention `@`, pour l'éditeur. */
export const GET: RequestHandler = ({ locals, params, url }) => {
	const suggestions = gateway.suggestMentions(requireAccount(locals), params.worldId, url.searchParams.get('q') ?? '');
	if (!suggestions) error(404, 'Introuvable');
	return json(suggestions, { headers: { 'cache-control': 'private, no-store' } });
};
