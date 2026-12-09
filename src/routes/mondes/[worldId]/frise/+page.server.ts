import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params }) => {
	const facts = gateway.timeline(requireAccount(locals), params.worldId);
	if (!facts) error(404, 'Introuvable');
	return { facts };
};
