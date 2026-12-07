import { error, fail, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params, url }) => {
	const account = requireAccount(locals, url);
	const invited = gateway.openInvite(account, params.token);
	if (!invited) error(404, 'Invitation invalide');
	if (invited.alreadyMember) redirect(303, `/mondes/${invited.worldId}`);
	return { worldName: invited.worldName, accountName: locals.user?.name ?? '' };
};

export const actions: Actions = {
	join: async ({ request, locals, params, url }) => {
		const account = requireAccount(locals, url);
		const memberName = String((await request.formData()).get('memberName') ?? '');
		const result = gateway.joinByInvite(account, params.token, { memberName });
		if ('problem' in result) {
			if (result.problem === 'invalid-invite') error(404, 'Invitation invalide');
			return fail(400, { problem: result.problem, memberName });
		}
		redirect(303, `/mondes/${result.worldId}`);
	}
};
