import { error, fail } from '@sveltejs/kit';
import { boundFromFields } from '#lib/dating.ts';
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
		const date = year.trim() || month || day.trim() ? boundFromFields(typed.currentDate) : null;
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
		const cleared = gateway.clearCurrentDate(requireAccount(locals), params.worldId);
		if ('problem' in cleared) error(404, 'Introuvable');
	}
};
