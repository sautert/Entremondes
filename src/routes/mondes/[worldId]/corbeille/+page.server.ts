import { error, fail, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { isTrashSort, sortSlugs, trashSorts } from '#lib/trash.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const slug = url.searchParams.get('sorte');
	const sort = trashSorts.find((s) => sortSlugs[s] === slug);
	const items = gateway.listTrash(requireAccount(locals), params.worldId, { sort });
	// La Corbeille n'est qu'au MJ : pour tout autre, elle n'existe pas.
	if (!items) error(404, 'Introuvable');
	return { items, sort: sort ?? null };
};

export const actions: Actions = {
	/** Restaure un élément, puis mène à sa page (à celle de sa Fiche de départ pour une Relation). */
	restaurer: async ({ request, locals, params }) => {
		const account = requireAccount(locals);
		const form = await request.formData();
		const sort = form.get('sort');
		const id = String(form.get('id') ?? '');
		if (!isTrashSort(sort)) error(404, 'Introuvable');
		const restored = gateway.restoreFromTrash(account, params.worldId, { sort, id });
		if ('problem' in restored) {
			if (restored.problem === 'entry-in-trash') return fail(409, { refused: id });
			error(404, 'Introuvable');
		}
		const worldHref = `/mondes/${params.worldId}`;
		if (sort === 'entry') redirect(303, `${worldHref}/fiches/${id}`);
		if (sort === 'note') redirect(303, `${worldHref}/notes/${id}`);
		const fromEntryId = gateway.openRelation(account, params.worldId, id)?.from.id;
		redirect(303, fromEntryId ? `${worldHref}/fiches/${fromEntryId}` : `${worldHref}/corbeille`);
	}
};
