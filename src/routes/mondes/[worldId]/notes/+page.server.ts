import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const kindId = url.searchParams.get('type') || undefined;
	const account = requireAccount(locals);
	const notes = gateway.listNotes(account, params.worldId, { kindId });
	const counts = gateway.countNotes(account, params.worldId);
	if (!notes || !counts) error(404, 'Introuvable');
	return { notes, counts, kindId };
};
