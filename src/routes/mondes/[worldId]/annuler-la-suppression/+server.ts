import { redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { isTrashSort, undoRefusedParam } from '#lib/trash.ts';
import type { RequestHandler } from './$types';

/**
 * « Supprimé · Annuler » : rend l'élément tout juste supprimé, puis mène à sa page (à la
 * page d'où l'on vient pour une Relation). Trop tard, ou impossible (une
 * Relation dont une Fiche vient de partir dans la Corbeille), on revient d'où l'on vient
 * avec un message.
 */
export const POST: RequestHandler = async ({ request, locals, params }) => {
	const account = requireAccount(locals);
	const form = await request.formData();
	const sort = form.get('sort');
	const id = String(form.get('id') ?? '');
	const worldHref = `/mondes/${params.worldId}`;
	// Seulement une page de ce Monde : jamais une adresse d'ailleurs.
	const sent = String(form.get('back') ?? '');
	const back = sent.startsWith(`${worldHref}/`) || sent === worldHref ? sent : worldHref;

	const undone = isTrashSort(sort) && gateway.undoDeletion(account, params.worldId, { sort, id });
	if (!undone || 'problem' in undone) {
		const refused = new URL(back, request.url);
		refused.searchParams.set(undoRefusedParam, '');
		redirect(303, refused.pathname + refused.search);
	}
	if (sort === 'entry') redirect(303, `${worldHref}/fiches/${id}`);
	if (sort === 'note') redirect(303, `${worldHref}/notes/${id}`);
	redirect(303, back);
};
