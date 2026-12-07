import { fail, redirect } from '@sveltejs/kit';
import { readSavedFrom, readVisibilityFields } from './form-fields.ts';
import type { RelationInput, SavedFrom, SaveRelationResult } from './world-gateway.ts';

/** Ce qu'envoie le formulaire d'une Relation ; l'autre Fiche (`toEntryId`) n'est choisie qu'à la création. */
export interface RelationFormValues extends RelationInput, SavedFrom {
	toEntryId: string;
}

/**
 * L'action du formulaire d'une Relation, nouvelle ou modifiée : enregistre par `save` et
 * revient à la page de la Fiche `backHref`. Un refus ou un Conflit réaffiche le
 * formulaire tel qu'envoyé ; « introuvable » le réaffiche aussi (`gone`). `isThere` dit si la
 * Relation est encore là pour le Membre.
 */
export async function submitRelationForm(
	request: Request,
	backHref: string,
	save: (values: RelationFormValues) => SaveRelationResult,
	isThere: () => boolean = () => true
) {
	const form = await request.formData();
	const values = {
		label: String(form.get('label') ?? ''),
		inverseLabel: String(form.get('inverseLabel') ?? ''),
		toEntryId: String(form.get('toEntryId') ?? ''),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
	const { confirmSelfExclusion: _, ...shown } = values;
	if (!isThere()) return fail(404, { problem: 'gone' as const, values: shown });
	const result = save(values);
	if ('conflict' in result) return fail(409, { conflict: result.conflict, values: shown });
	if ('problem' in result) {
		const problem = result.problem === 'not-found' ? ('gone' as const) : result.problem;
		return fail(problem === 'gone' ? 404 : 400, { problem, values: shown });
	}
	redirect(303, backHref);
}
