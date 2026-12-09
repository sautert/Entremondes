import { error, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { factAnchor } from '#lib/timeline.ts';
import type { RequestHandler } from './$types';

/**
 * Les flèches de l'ordre manuel : monte ou descend un fait parmi ceux de son rang, puis
 * revient sur ce fait de la Frise, avec les paramètres de la page (le filtre). Refusé (le fait
 * n'est plus visible, ou n'a plus ce voisin), on revient de même : la Frise rechargée suffit.
 */
export const POST: RequestHandler = async ({ request, locals, params, url }) => {
	const account = requireAccount(locals);
	const form = await request.formData();
	const entryId = String(form.get('entryId') ?? '');
	const direction = form.get('direction') === 'monter' ? 'up' : 'down';

	if (!gateway.moveOnTimeline(account, params.worldId, entryId, direction)) error(404, 'Introuvable');
	redirect(303, `/mondes/${params.worldId}/frise${url.search}#${factAnchor(entryId)}`);
};
