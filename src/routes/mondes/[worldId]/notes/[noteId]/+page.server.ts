import { error, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderShownText } from '#lib/server/shown-text.ts';
import { withDeletedNotice } from '#lib/trash.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const opened = gateway.openNote(requireAccount(locals), params.worldId, params.noteId);
	if (!opened) error(404, 'Introuvable');
	const { world } = await parent();
	const { text, passages, revisionId: _, ...note } = opened;
	return { note, html: renderShownText({ text, passages }, { worldId: world.id, meId: world.myMemberId }) };
};

export const actions: Actions = {
	supprimer: ({ locals, params }) => {
		const account = requireAccount(locals);
		if ('problem' in gateway.deleteNote(account, params.worldId, params.noteId)) error(404, 'Introuvable');
		redirect(303, withDeletedNotice(`/mondes/${params.worldId}/notes`, { sort: 'note', id: params.noteId }));
	}
};
