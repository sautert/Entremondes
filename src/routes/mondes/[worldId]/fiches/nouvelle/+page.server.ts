import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitEntryForm } from '#lib/server/entry-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { emptyText } from '#lib/text/document.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const members = gateway.listMembers(requireAccount(locals), params.worldId);
	if (!members) error(404, 'Introuvable');
	return { kindId: url.searchParams.get('type') ?? '', text: emptyText(), members };
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitEntryForm(request, account, params.worldId, (input) =>
			gateway.createEntry(account, params.worldId, input)
		);
	}
};
