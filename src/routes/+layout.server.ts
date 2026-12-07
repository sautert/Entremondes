import type { LayoutServerLoad } from './$types';

/** Le compte connecté, tel que Discord le donne à la dernière connexion. */
export const load: LayoutServerLoad = ({ locals }) => ({
	account: locals.user ? { name: locals.user.name, image: locals.user.image ?? null } : null
});
