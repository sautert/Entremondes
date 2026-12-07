import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitEntryForm } from '#lib/server/entry-form.ts';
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
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		// Avant tout, même le nouveau Type : rien ne s'écrit pour une Fiche invisible.
		if (!gateway.openEntry(account, params.worldId, params.entryId)) error(404, 'Introuvable');
		return submitEntryForm(request, account, params.worldId, (input) =>
			gateway.saveEntry(account, params.worldId, params.entryId, input)
		);
	}
};
