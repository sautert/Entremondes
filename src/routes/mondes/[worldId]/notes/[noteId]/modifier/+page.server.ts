import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitNoteForm } from '#lib/server/note-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const note = gateway.openNote(account, params.worldId, params.noteId);
	const members = gateway.listMembers(account, params.worldId);
	if (!note || !members) error(404, 'Introuvable');
	return { note, members };
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitNoteForm(
			request,
			account,
			params.worldId,
			(input) => gateway.saveNote(account, params.worldId, params.noteId, input),
			// Avant tout, même le nouveau Type : rien ne s'écrit pour une Note invisible.
			gateway.openNote(account, params.worldId, params.noteId) !== null
		);
	}
};
