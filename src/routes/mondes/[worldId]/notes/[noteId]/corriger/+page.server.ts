import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitNoteCorrection } from '#lib/server/correction-form.ts';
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
	default: ({ request, locals, params }) =>
		submitNoteCorrection(request, requireAccount(locals), params.worldId, params.noteId)
};
