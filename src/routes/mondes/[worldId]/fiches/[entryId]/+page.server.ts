import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderText } from '#lib/server/text-model.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const opened = gateway.openEntry(requireAccount(locals), params.worldId, params.entryId);
	if (!opened) error(404, 'Introuvable');
	const { text, revisionId: _, ...entry } = opened;
	return { entry, html: renderText(text) };
};
