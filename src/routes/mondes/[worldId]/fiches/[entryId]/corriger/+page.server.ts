import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitEntryCorrection } from '#lib/server/correction-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const entry = gateway.openEntry(account, params.worldId, params.entryId);
	const members = gateway.listMembers(account, params.worldId);
	if (!entry || !members) error(404, 'Introuvable');
	return { entry, members };
};

export const actions: Actions = {
	default: ({ request, locals, params }) =>
		submitEntryCorrection(request, requireAccount(locals), params.worldId, params.entryId)
};
