import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const note = gateway.openNote(account, params.worldId, params.noteId);
	const versions = gateway.listNoteHistory(account, params.worldId, params.noteId);
	if (!note || !versions) error(404, 'Introuvable');
	return { note: { id: note.id, title: note.title }, versions };
};
