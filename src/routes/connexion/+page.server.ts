import { error, redirect } from '@sveltejs/kit';
import { isTestLoginAvailable, isTestPersona, testPersonas } from '#lib/server/auth/test-login.ts';
import { auth, testLoginConfig } from '#lib/server/app.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ request, locals, getClientAddress }) => {
	const available = isTestLoginAvailable(testLoginConfig, {
		headers: request.headers,
		clientAddress: getClientAddress()
	});
	return {
		currentName: locals.user?.name ?? null,
		testPersonas: available
			? Object.entries(testPersonas).map(([key, { name }]) => ({ key, name }))
			: []
	};
};

export const actions: Actions = {
	test: async ({ request, getClientAddress }) => {
		const persona = (await request.formData()).get('persona');
		if (!isTestPersona(persona)) error(400);
		await auth.api.signInTestPersona({
			body: { persona, clientAddress: getClientAddress() },
			headers: request.headers
		});
		redirect(303, '/');
	}
};
