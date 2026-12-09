import { error, fail } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const members = gateway.listMembers(account, params.worldId);
	if (!members) error(404, 'Introuvable');
	return { members, removedMembers: gateway.listRemovedMembers(account, params.worldId) };
};

/** Le Membre visé par le formulaire. */
async function memberIdOf(request: Request) {
	return String((await request.formData()).get('memberId') ?? '');
}

export const actions: Actions = {
	rename: async ({ request, locals, params }) => {
		const account = requireAccount(locals);
		const memberName = String((await request.formData()).get('memberName') ?? '');
		const result = gateway.renameMember(account, params.worldId, { memberName });
		if ('problem' in result) {
			if (result.problem === 'not-found') error(404, 'Introuvable');
			return fail(400, { problem: result.problem, memberName });
		}
	},

	color: async ({ request, locals, params }) => {
		const color = String((await request.formData()).get('color') ?? '');
		const result = gateway.chooseWorldColor(requireAccount(locals), params.worldId, color);
		if ('problem' in result) {
			if (result.problem === 'not-found') error(404, 'Introuvable');
			return fail(400, { colorProblem: result.problem });
		}
	},

	remove: async ({ request, locals, params }) => {
		// Le MJ n'a pas de bouton pour se retirer lui-même : seul un envoi forgé arrive à ce refus.
		const result = gateway.removeMember(requireAccount(locals), params.worldId, await memberIdOf(request));
		if ('problem' in result)
			error(result.problem === 'not-found' ? 404 : 400, result.problem === 'not-found' ? 'Introuvable' : 'Refusé');
	},

	reinstate: async ({ request, locals, params }) => {
		const result = gateway.reinstateMember(requireAccount(locals), params.worldId, await memberIdOf(request));
		if ('problem' in result) error(404, 'Introuvable');
	}
};
