import { error, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRelationForm } from '#lib/server/relation-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { OpenedRelation } from '#lib/server/world-gateway.ts';
import type { Actions, PageServerLoad } from './$types';

/**
 * La page de Fiche où revenir : celle d'où l'on vient (`?fiche=`) si c'est une extrémité
 * de la Relation, sinon sa Fiche de départ.
 */
function backHref(worldId: string, relation: OpenedRelation, url: URL) {
	const from = url.searchParams.get('fiche');
	const entryId = from === relation.to.id ? from : relation.from.id;
	return `/mondes/${worldId}/fiches/${entryId}`;
}

function openOr404(locals: App.Locals, worldId: string, relationId: string) {
	const relation = gateway.openRelation(requireAccount(locals), worldId, relationId);
	if (!relation) error(404, 'Introuvable');
	return relation;
}

export const load: PageServerLoad = ({ locals, params, url }) => {
	const relation = openOr404(locals, params.worldId, params.relationId);
	const members = gateway.listMembers(requireAccount(locals), params.worldId);
	if (!members) error(404, 'Introuvable');
	const fiche = url.searchParams.get('fiche');
	return { relation, members, backHref: backHref(params.worldId, relation, url), keep: fiche ? `&fiche=${encodeURIComponent(fiche)}` : '' };
};

export const actions: Actions = {
	enregistrer: ({ request, locals, params, url }) => {
		const account = requireAccount(locals);
		const relation = openOr404(locals, params.worldId, params.relationId);
		return submitRelationForm(request, backHref(params.worldId, relation, url), (input) =>
			gateway.saveRelation(account, params.worldId, params.relationId, input)
		);
	},
	supprimer: ({ locals, params, url }) => {
		const relation = openOr404(locals, params.worldId, params.relationId);
		const result = gateway.deleteRelation(requireAccount(locals), params.worldId, params.relationId);
		if ('problem' in result) error(404, 'Introuvable');
		redirect(303, backHref(params.worldId, relation, url));
	}
};
