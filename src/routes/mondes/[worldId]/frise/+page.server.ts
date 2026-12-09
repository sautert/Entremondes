import { error, fail } from '@sveltejs/kit';
import { datingFromFields } from '#lib/dating.ts';
import { readTimelineSettingsForm } from '#lib/form-values.ts';
import { gateway } from '#lib/server/app.ts';
import { requireAccount } from '#lib/server/session.ts';
import { overlaps, periodFilter } from '#lib/timeline.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const facts = gateway.timeline(requireAccount(locals), params.worldId);
	if (!facts) error(404, 'Introuvable');

	// Le filtre de période (?de=&a=) : seuls les faits qui le recoupent.
	const period = periodFilter(url.searchParams);
	return { facts: facts.filter((fact) => overlaps(fact.dating, period)), period };
};

export const actions: Actions = {
	/** Le MJ règle les libellés d'ère et la Date en cours ; sans année, mois ni jour, il n'y a pas de Date en cours. */
	reglages: async ({ request, locals, params }) => {
		const typed = readTimelineSettingsForm(await request.formData());
		const { year, month, day } = typed.currentDate;
		const date =
			year.trim() || month || day.trim()
				? datingFromFields({
						form: 'instant',
						start: { year, month, day, approximate: false },
						end: { year: '', month: '', day: '', approximate: false }
					})!.start
				: null;
		const saved = gateway.setTimelineSettings(requireAccount(locals), params.worldId, {
			eraLabels: typed.eraLabels,
			currentDate: date
		});
		if ('problem' in saved) {
			if (saved.problem === 'not-found') error(404, 'Introuvable');
			return fail(400, { problem: saved.problem, typed });
		}
	},

	/** Le MJ efface la Date en cours, sans toucher aux libellés d'ère. */
	effacerDate: ({ locals, params }) => {
		const account = requireAccount(locals);
		const world = gateway.openWorld(account, params.worldId);
		if (!world) error(404, 'Introuvable');
		const eraLabels = { positive: world.eraLabels.positive ?? '', negative: world.eraLabels.negative ?? '' };
		const saved = gateway.setTimelineSettings(account, params.worldId, { eraLabels, currentDate: null });
		if ('problem' in saved) error(404, 'Introuvable');
	}
};
