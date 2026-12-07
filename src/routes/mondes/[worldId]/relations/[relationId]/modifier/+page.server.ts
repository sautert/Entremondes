import { error, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRelationForm } from '#lib/server/relation-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Account } from '#lib/server/world-gateway.ts';
import type { Actions, PageServerLoad } from './$types';

/**
 * La Relation, et la page de Fiche où revenir : celle d'où l'on vient (`?fiche=`) si
 * c'est une extrémité de la Relation, sinon sa Fiche de départ. Ouverte d'abord, pour
 * revenir à une Fiche visible même si l'enregistrement en exclut le Membre.
 */
function openWithReturn(account: Account, worldId: string, relationId: string, url: URL) {
	const relation = gateway.openRelation(account, worldId, relationId);
	if (!relation) error(404, 'Introuvable');
	const returnEntryId = url.searchParams.get('fiche') === relation.to.id ? relation.to.id : relation.from.id;
	return { relation, returnEntryId, backHref: `/mondes/${worldId}/fiches/${returnEntryId}` };
}

export const load: PageServerLoad = ({ locals, params, url }) => {
	const account = requireAccount(locals);
	const { relation, returnEntryId, backHref } = openWithReturn(account, params.worldId, params.relationId, url);
	const members = gateway.listMembers(account, params.worldId);
	if (!members) error(404, 'Introuvable');
	return { relation, members, returnEntryId, backHref };
};

export const actions: Actions = {
	save: ({ request, locals, params, url }) => {
		const account = requireAccount(locals);
		// Ouverte d'abord : revenir à une Fiche visible même si l'enregistrement en exclut le Membre.
		const relation = gateway.openRelation(account, params.worldId, params.relationId);
		const backHref = relation ? openWithReturn(account, params.worldId, params.relationId, url).backHref : '';
		return submitRelationForm(
			request,
			backHref,
			(values) => gateway.saveRelation(account, params.worldId, params.relationId, values),
			() => relation !== null
		);
	},
	delete: ({ locals, params, url }) => {
		const account = requireAccount(locals);
		const { backHref } = openWithReturn(account, params.worldId, params.relationId, url);
		if ('problem' in gateway.deleteRelation(account, params.worldId, params.relationId)) error(404, 'Introuvable');
		redirect(303, backHref);
	}
};
