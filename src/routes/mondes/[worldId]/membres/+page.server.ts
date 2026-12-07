import { error, fail } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const members = gateway.listMembers(requireAccount(locals), params.worldId);
	if (!members) error(404, 'Introuvable');
	return { members };
};

export const actions: Actions = {
	rename: async ({ request, locals, params }) => {
		const account = requireAccount(locals);
		const memberName = String((await request.formData()).get('memberName') ?? '');
		const result = gateway.renameMember(account, params.worldId, { memberName });
		if ('ok' in result) return { renamed: true };
		if (result.problem === 'not-found') error(404, 'Introuvable');
		return fail(400, { problem: result.problem, memberName });
	}
};
