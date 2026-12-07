import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const notes = gateway.listNotes(account, params.worldId);
	const counts = gateway.countNotes(account, params.worldId);
	if (!notes || !counts) error(404, 'Introuvable');
	return { notes, counts };
};
