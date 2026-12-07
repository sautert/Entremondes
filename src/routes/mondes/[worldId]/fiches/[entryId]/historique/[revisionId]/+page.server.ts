import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRestoreForm } from '#lib/server/restore-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderShownText } from '#lib/server/shown-text.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const opened = gateway.openEntryRevision(requireAccount(locals), params.worldId, params.entryId, params.revisionId);
	if (!opened) error(404, 'Introuvable');
	const { world } = await parent();
	const { text, passages, ...revision } = opened;
	return {
		entryId: params.entryId,
		revision,
		html: renderShownText({ text, passages }, { worldId: world.id, meId: world.myMemberId })
	};
};

export const actions: Actions = {
	restaurer: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitRestoreForm(
			request,
			(input) => gateway.restoreEntryRevision(account, params.worldId, params.entryId, input),
			({ entryId }) =>
				`/mondes/${params.worldId}/fiches${gateway.openEntry(account, params.worldId, entryId) ? `/${entryId}` : ''}`
		);
	}
};
