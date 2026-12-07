import { error } from '@sveltejs/kit';
import { gateway } from '#lib/server/app.ts';
import { submitRelationForm } from '#lib/server/relation-form.ts';
import { requireAccount } from '#lib/server/session.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
	const account = requireAccount(locals);
	const opened = gateway.openEntry(account, params.worldId, params.entryId);
	const entries = gateway.listEntries(account, params.worldId);
	const members = gateway.listMembers(account, params.worldId);
	if (!opened || !entries || !members) error(404, 'Introuvable');
	return {
		entry: { id: opened.id, name: opened.name },
		others: entries.filter((e) => e.id !== opened.id),
		members
	};
};

export const actions: Actions = {
	default: ({ request, locals, params }) => {
		const account = requireAccount(locals);
		return submitRelationForm(request, `/mondes/${params.worldId}/fiches/${params.entryId}`, (input, form) =>
			gateway.createRelation(account, params.worldId, {
				...input,
				fromEntryId: params.entryId,
				toEntryId: String(form.get('toEntryId') ?? '')
			})
		);
	}
};
