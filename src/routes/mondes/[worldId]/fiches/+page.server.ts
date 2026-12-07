import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const kindId = url.searchParams.get('type') || undefined;
	const account = requireAccount(locals);
	const entries = gateway.listEntries(account, params.worldId, { kindId });
	const counts = gateway.countEntries(account, params.worldId);
	if (!entries || !counts) error(404, 'Introuvable');
	return { entries, counts, kindId };
};
