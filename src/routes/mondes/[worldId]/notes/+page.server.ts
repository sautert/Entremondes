import { error } from '@sveltejs/kit';
import { kindIdFrom } from '#lib/kinds.ts';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url, parent }) => {
	// Le filtre par Type (`?type=`) : un Type de Note de ce Monde, sinon aucun filtre.
	const kindId = kindIdFrom(url, (await parent()).world.noteKinds);
	const account = requireAccount(locals);
	const notes = gateway.listNotes(account, params.worldId, { kindId });
	const counts = gateway.countNotes(account, params.worldId);
	if (!notes || !counts) error(404, 'Introuvable');
	return { notes, counts, kindId };
};
