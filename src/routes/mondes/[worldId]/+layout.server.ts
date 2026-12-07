import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { worldClosed } from '#lib/world-closed.ts';
import type { LayoutServerLoad } from './$types';

/**
 * Le Monde, vérifié à chaque navigation (adresse et paramètres), même dans un onglet ouvert : un Membre
 * retiré le perd dès sa requête suivante. `invalidate(worldClosed.dependency)` le revérifie.
 */
export const load: LayoutServerLoad = ({ locals, params, url, depends }) => {
	void url.pathname;
	void url.search;
	depends(worldClosed.dependency);
	const account = requireAccount(locals);
	const world = gateway.openWorld(account, params.worldId);
	if (!world) error(404, worldClosed.error);
	return { world, myWorlds: gateway.listMyWorlds(account) };
};
