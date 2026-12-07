import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const entry = gateway.openEntry(account, params.worldId, params.entryId);
	const versions = gateway.listEntryHistory(account, params.worldId, params.entryId);
	if (!entry || !versions) error(404, 'Introuvable');
	return { entry: { id: entry.id, name: entry.name }, versions };
};
