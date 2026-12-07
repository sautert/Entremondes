import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { renderText } from '#lib/server/text-model.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const opened = gateway.openNote(requireAccount(locals), params.worldId, params.noteId);
	if (!opened) error(404, 'Introuvable');
	const { text, revisionId: _, ...note } = opened;
	return { note, html: renderText(text) };
};
