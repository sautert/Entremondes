import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const world = gateway.openWorld(account, params.worldId);
	if (!world) error(404, 'Introuvable');
	return { world, myWorlds: gateway.listMyWorlds(account) };
};
