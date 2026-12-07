import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderShownText } from '#lib/server/shown-text.ts';
import type { PageServerLoad } from './$types';

/** Une Fiche de la Corbeille, en lecture seule, pour le MJ. */
export const load: PageServerLoad = async ({ locals, params, parent }) => {
	const opened = gateway.openTrashedEntry(requireAccount(locals), params.worldId, params.entryId);
	if (!opened) error(404, 'Introuvable');
	const { world } = await parent();
	const { text, passages, ...entry } = opened;
	return { entry, html: renderShownText({ text, passages }, { worldId: world.id, meId: world.myMemberId }) };
};
