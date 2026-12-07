import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitEntryForm } from '#lib/server/entry-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const entry = gateway.openEntry(requireAccount(locals), params.worldId, params.entryId);
	if (!entry) error(404, 'Introuvable');
	return { entry };
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitEntryForm(request, account, params.worldId, (input) =>
			gateway.saveEntry(account, params.worldId, params.entryId, input)
		);
	}
};
