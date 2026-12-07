import { fail, redirect } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	const account = requireAccount(locals);
	return {
		accountName: locals.user?.name ?? '',
		worlds: gateway.listMyWorlds(account)
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const account = requireAccount(locals);
		const form = await request.formData();
		const name = String(form.get('name') ?? '');
		const memberName = String(form.get('memberName') ?? '');

		const result = gateway.createWorld(account, { name, memberName });
		if ('problem' in result) return fail(400, { problem: result.problem, name, memberName });
		redirect(303, `/mondes/${result.id}`);
	}
};
