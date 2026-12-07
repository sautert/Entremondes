import { fail } from '@sveltejs/kit';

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
