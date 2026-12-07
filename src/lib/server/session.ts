import { redirect } from '@sveltejs/kit';
import type { Account } from './world-gateway.ts';

/**
 * Le compte connecté, ou une redirection vers la connexion. Avec `returnTo`, la
 * connexion ramène ensuite à cette adresse (par exemple une Invitation).
 */
export function requireAccount(locals: App.Locals, returnTo?: URL): Account {
	if (!locals.user) {
		redirect(303, returnTo ? `/connexion?suite=${encodeURIComponent(returnTo.pathname)}` : '/connexion');
	}
	return { id: locals.user.id };
}

/** L'adresse où revenir après la connexion : un chemin de l'application, sinon l'accueil. */
export function safeReturnPath(value: unknown) {
	return typeof value === 'string' && /^\/(?![/\\])/.test(value) ? value : '/';
}
