import { fail } from '@sveltejs/kit';
import type { Visibility, VisibilityLevel } from '../visibility.ts';
import type { SavedFrom } from './world-gateway.ts';

// Les champs communs aux formulaires d'une Fiche, d'une Note et d'une Relation.

/** La Visibilité choisie (`VisibilityField`) et la confirmation de s'en exclure. */
export function readVisibilityFields(form: FormData): { visibility: Visibility; confirmSelfExclusion: boolean } {
	return {
		// Le niveau est vérifié par la porte, qui refuse un niveau inconnu.
		visibility: {
			level: (String(form.get('visibility') ?? '') || 'world') as VisibilityLevel,
			memberIds: form.getAll('chosenMember').map(String)
		},
		confirmSelfExclusion: form.has('confirmSelfExclusion')
	};
}

/**
 * D'où part l'enregistrement (`SavedFromFields`) : la Version ouverte, et après un
 * Conflit, la Version courante que le Membre a vue. Vides à la création.
 */
export function readSavedFrom(form: FormData): SavedFrom {
	const overRevisionId = String(form.get('overRevisionId') ?? '');
	return { baseRevisionId: String(form.get('baseRevisionId') ?? ''), ...(overRevisionId && { overRevisionId }) };
}

/** Le texte envoyé par l'éditeur, JSON ProseMirror sérialisé ; `null` s'il est illisible. */
export function parseText(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/**
 * La réponse à un enregistrement refusé ou en Conflit, qui réaffiche le formulaire tel
 * qu'envoyé (`values`). « Introuvable » devient `gone` : l'élément a disparu pour le
 * Membre (supprimé, ou devenu invisible), et son brouillon reste à l'écran.
 */
export function refusedSave<P extends string, V, C = never>(result: { problem: P } | { conflict: C }, values: V) {
	if ('conflict' in result) return fail(409, { conflict: result.conflict, values });
	const problem: Exclude<P, 'not-found'> | 'gone' =
		result.problem === 'not-found' ? 'gone' : (result.problem as Exclude<P, 'not-found'>);
	return fail(problem === 'gone' ? 404 : 400, { problem, values });
}
