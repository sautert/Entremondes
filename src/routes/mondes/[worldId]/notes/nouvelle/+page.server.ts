import { error } from '@sveltejs/kit';
import { kindIdFrom } from '#lib/kinds.ts';
import { gateway } from '#lib/server/app.ts';
import { submitNoteForm } from '#lib/server/note-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { emptyText } from '#lib/text/document.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url, parent }) => {
	const members = gateway.listMembers(requireAccount(locals), params.worldId);
	if (!members) error(404, 'Introuvable');
	// Le Type proposé : celui du filtre de la page Notes (`?type=`), s'il est un Type de Note de ce Monde ; sinon aucun.
	const kindId = kindIdFrom(url, (await parent()).world.noteKinds) ?? '';
	return { kindId, text: emptyText(), members };
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitNoteForm(request, account, params.worldId, (input) =>
			gateway.createNote(account, params.worldId, input)
		);
	}
};
