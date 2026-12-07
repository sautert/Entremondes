import { redirect } from '@sveltejs/kit';
import type { Account } from './world-gateway.ts';

/** Le compte connecté, ou une redirection vers la connexion. */
export function requireAccount(locals: App.Locals): Account {
	if (!locals.user) redirect(303, '/connexion');
	return { id: locals.user.id };
}
