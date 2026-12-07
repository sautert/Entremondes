import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRestoreForm } from '#lib/server/restore-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderShownText } from '#lib/server/shown-text.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const opened = gateway.openNoteRevision(requireAccount(locals), params.worldId, params.noteId, params.revisionId);
	if (!opened) error(404, 'Introuvable');
	const { world } = await parent();
	const { text, passages, ...revision } = opened;
	return {
		noteId: params.noteId,
		revision,
		html: renderShownText({ text, passages }, { worldId: world.id, meId: world.myMemberId })
	};
};

export const actions: Actions = {
	restaurer: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitRestoreForm(
			request,
			(input) => gateway.restoreNoteRevision(account, params.worldId, params.noteId, input),
			({ noteId }) =>
				`/mondes/${params.worldId}/notes${gateway.openNote(account, params.worldId, noteId) ? `/${noteId}` : ''}`
		);
	}
};
