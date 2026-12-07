import { error, redirect } from '@sveltejs/kit';
import { isTestLoginAvailable, isTestPersona, testPersonas } from '#lib/server/auth/test-login.ts';
import { auth, testLoginConfig } from '#lib/server/app.ts';
import { safeReturnPath } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ request, locals, url, getClientAddress }) => {
	const available = isTestLoginAvailable(testLoginConfig, {
		headers: request.headers,
		clientAddress: getClientAddress()
	});
	return {
		currentName: locals.user?.name ?? null,
		returnTo: safeReturnPath(url.searchParams.get('suite')),
		testPersonas: available
			? Object.entries(testPersonas).map(([key, { name }]) => ({ key, name }))
			: []
	};
};

export const actions: Actions = {
	test: async ({ request, getClientAddress }) => {
		const form = await request.formData();
		const persona = form.get('persona');
		if (!isTestPersona(persona)) error(400);
		await auth.api.signInTestPersona({
			body: { persona, clientAddress: getClientAddress() },
			headers: request.headers
		});
		redirect(303, safeReturnPath(form.get('suite')));
	}
};
