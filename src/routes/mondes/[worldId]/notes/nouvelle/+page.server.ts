import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitNoteForm } from '#lib/server/note-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { emptyText } from '#lib/text/document.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const members = gateway.listMembers(requireAccount(locals), params.worldId);
	if (!members) error(404, 'Introuvable');
	return { text: emptyText(), members };
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitNoteForm(request, account, params.worldId, (input) =>
			gateway.createNote(account, params.worldId, input)
		);
	}
};
