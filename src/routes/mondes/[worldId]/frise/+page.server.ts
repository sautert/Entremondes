import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { overlaps, periodFilter } from '#lib/timeline.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const facts = gateway.timeline(requireAccount(locals), params.worldId);
	if (!facts) error(404, 'Introuvable');

	// Le filtre de période (?de=&a=) : seuls les faits qui le recoupent.
	const period = periodFilter(url.searchParams);
	return { facts: facts.filter((fact) => overlaps(fact.dating, period)), period };
};
