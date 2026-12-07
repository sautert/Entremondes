import { error, fail, redirect } from '@sveltejs/kit';
import { readVisibilityFields } from './form-fields.ts';
import type { RelationInput, SaveRelationResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Relation, nouvelle ou modifiée : enregistre par `save`
 * (qui reçoit aussi le formulaire, pour l'autre Fiche à la création) et revient à la
 * page de la Fiche `backHref`. Un refus réaffiche le formulaire tel qu'envoyé ;
 * « introuvable » devient une 404.
 */
export async function submitRelationForm(
	request: Request,
	backHref: string,
	save: (input: RelationInput, form: FormData) => SaveRelationResult
) {
	const form = await request.formData();
	const values = {
		label: String(form.get('label') ?? ''),
		inverseLabel: String(form.get('inverseLabel') ?? ''),
		...readVisibilityFields(form)
	};
	const result = save(values, form);
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		const { confirmSelfExclusion: _, ...shown } = values;
		return fail(400, { problem: result.problem, values: shown, toEntryId: String(form.get('toEntryId') ?? '') });
	}
	redirect(303, backHref);
}
