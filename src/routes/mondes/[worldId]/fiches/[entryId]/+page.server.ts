import { error, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRestoreForm } from '#lib/server/restore-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderShownText } from '#lib/server/shown-text.ts';
import { withDeletedNotice } from '#lib/trash.ts';
import type { Actions, PageServerLoad } from './$types';

/** La Relation dont l'historique est ouvert sur la page (`?historique=`), s'il y en a une. */
function relationInHistory(url: URL) {
	return url.searchParams.get('historique');
}

export const load: PageServerLoad = async ({ locals, params, parent, url }) => {
	const account = requireAccount(locals);
	const opened = gateway.openEntry(account, params.worldId, params.entryId);
	if (!opened) error(404, 'Introuvable');
	const { world } = await parent();
	const { text, passages, revisionId: _, ...entry } = opened;
	// L'historique d'une Relation de cette Fiche seulement, lu sur sa page, sans page à part.
	const relationId = relationInHistory(url);
	const relationHistory =
		relationId && entry.relations.some((r) => r.id === relationId)
			? gateway.listRelationHistory(account, params.worldId, relationId)
			: null;
	return {
		entry,
		html: renderShownText({ text, passages }, { worldId: world.id, meId: world.myMemberId }),
		relationHistory: relationHistory && { relationId: relationId!, versions: relationHistory }
	};
};

export const actions: Actions = {
	supprimer: ({ locals, params }) => {
		const account = requireAccount(locals);
		if ('problem' in gateway.deleteEntry(account, params.worldId, params.entryId)) error(404, 'Introuvable');
		redirect(303, withDeletedNotice(`/mondes/${params.worldId}/fiches`, { sort: 'entry', id: params.entryId }));
	},
	restaurerRelation: ({ request, locals, params, url }) => {
		const account = requireAccount(locals);
		const relationId = relationInHistory(url) ?? '';
		// Une Relation de cette Fiche seulement, comme son historique sur la page.
		const ofThisEntry = !!gateway
			.openEntry(account, params.worldId, params.entryId)
			?.relations.some((r) => r.id === relationId);
		return submitRestoreForm(
			request,
			(input) =>
				ofThisEntry
					? gateway.restoreRelationRevision(account, params.worldId, relationId, input)
					: { problem: 'not-found' as const },
			() => `/mondes/${params.worldId}/fiches/${params.entryId}?historique=${encodeURIComponent(relationId)}`
		);
	}
};
