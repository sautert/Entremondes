import { error, fail, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { SetIllustrationResult } from '#lib/server/world-gateway.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const opened = gateway.openEntry(requireAccount(locals), params.worldId, params.entryId);
	if (!opened) error(404, 'Introuvable');
	return { entry: { id: opened.id, name: opened.name, illustration: opened.illustration } };
};

/** Mène à la Fiche après un changement réussi ; « introuvable » devient une 404. */
function done(result: SetIllustrationResult, params: { worldId: string; entryId: string }) {
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		return fail(400, { problem: result.problem });
	}
	redirect(303, `/mondes/${params.worldId}/fiches/${params.entryId}`);
}

export const actions: Actions = {
	send: async ({ request, locals, params }) => {
		const account = requireAccount(locals);
		const file = (await request.formData()).get('illustration');
		const upload = file instanceof File ? new Uint8Array(await file.arrayBuffer()) : new Uint8Array();
		return done(await gateway.setIllustration(account, params.worldId, params.entryId, upload), params);
	},
	remove: ({ locals, params }) =>
		done(gateway.removeIllustration(requireAccount(locals), params.worldId, params.entryId), params)
};
