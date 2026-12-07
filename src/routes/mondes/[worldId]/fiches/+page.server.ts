import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const kindId = url.searchParams.get('type') || undefined;
	const entries = gateway.listEntries(requireAccount(locals), params.worldId, { kindId });
	if (!entries) error(404, 'Introuvable');
	return { entries, kindId };
};
