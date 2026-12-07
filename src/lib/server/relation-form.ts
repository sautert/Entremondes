import { error, fail, redirect } from '@sveltejs/kit';
import { readVisibilityFields } from './form-fields.ts';
import type { RelationInput, SaveRelationResult } from './world-gateway.ts';

/** Ce qu'envoie le formulaire d'une Relation ; l'autre Fiche (`toEntryId`) n'est choisie qu'à la création. */
export interface RelationFormValues extends RelationInput {
	toEntryId: string;
}

/**
 * L'action du formulaire d'une Relation, nouvelle ou modifiée : enregistre par `save` et
 * revient à la page de la Fiche `backHref`. Un refus réaffiche le formulaire tel
 * qu'envoyé ; « introuvable » devient une 404.
 */
export async function submitRelationForm(
	request: Request,
	backHref: string,
	save: (values: RelationFormValues) => SaveRelationResult
) {
	const form = await request.formData();
	const values = {
		label: String(form.get('label') ?? ''),
		inverseLabel: String(form.get('inverseLabel') ?? ''),
		toEntryId: String(form.get('toEntryId') ?? ''),
		...readVisibilityFields(form)
	};
	const result = save(values);
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		const { confirmSelfExclusion: _, ...shown } = values;
		return fail(400, { problem: result.problem, values: shown });
	}
	redirect(303, backHref);
}
