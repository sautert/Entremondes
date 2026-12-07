import type { Visibility, VisibilityLevel } from '../visibility.ts';

// Les champs communs aux formulaires d'une Fiche et d'une Note.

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

/** Le texte envoyé par l'éditeur, JSON ProseMirror sérialisé ; `null` s'il est illisible. */
export function parseText(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}
