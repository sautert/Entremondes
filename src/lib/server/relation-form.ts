import { redirect } from '@sveltejs/kit';
import { readRelationForm, shownValues } from '../form-values.ts';
import { refusedSave } from './form-fields.ts';
import type { RelationInput, SavedFrom, SaveRelationResult } from './world-gateway.ts';

/** Ce qu'envoie le formulaire d'une Relation ; l'autre Fiche (`toEntryId`) n'est choisie qu'à la création. */
export interface RelationFormValues extends RelationInput, SavedFrom {
	toEntryId: string;
}

/**
 * L'action du formulaire d'une Relation, nouvelle ou modifiée : enregistre par `save` et
 * revient à la page de la Fiche `backHref`. Un refus ou un Conflit réaffiche le
 * formulaire tel qu'envoyé ; « introuvable » le réaffiche aussi (`gone`), comme un
 * `backHref` à `null` : la Relation n'est plus là pour le Membre.
 */
export async function submitRelationForm(
	request: Request,
	backHref: string | null,
	save: (values: RelationFormValues) => SaveRelationResult
) {
	const values = readRelationForm(await request.formData());
	const result = backHref === null ? { problem: 'not-found' as const } : save(values);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shownValues(values));
	redirect(303, backHref!);
}
