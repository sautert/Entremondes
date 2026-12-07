import type { JSONContent } from '@tiptap/core';
import type { SavedFrom } from './server/world-gateway.ts';
import type { Visibility, VisibilityLevel } from './visibility.ts';

// La lecture des formulaires d'une Fiche, d'une Note et d'une Relation. Pure : le serveur
// s'en sert pour un envoi, le navigateur pour un brouillon local retrouvé.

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
 * D'où part l'enregistrement (`SaveActions`) : la Version ouverte, et après un
 * Conflit, la Version courante que le Membre a vue. Vides à la création.
 */
export function readSavedFrom(form: FormData): SavedFrom {
	const overRevisionId = String(form.get('overRevisionId') ?? '');
	return { baseRevisionId: String(form.get('baseRevisionId') ?? ''), ...(overRevisionId && { overRevisionId }) };
}

/** Le texte envoyé par l'éditeur, JSON ProseMirror sérialisé ; `null` s'il est illisible. */
export function parseText(text: string): JSONContent | null {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

const field = (form: FormData, name: string) => String(form.get(name) ?? '');

/** Ce qu'envoie le formulaire d'une Fiche. */
export function readEntryForm(form: FormData) {
	return {
		name: field(form, 'name'),
		kindId: field(form, 'kindId'),
		newKind: field(form, 'newKind'),
		aliases: form.getAll('alias').map(String),
		text: parseText(field(form, 'text')),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
}

/** Ce qu'envoie le formulaire d'une Note. */
export function readNoteForm(form: FormData) {
	return {
		title: field(form, 'title'),
		text: parseText(field(form, 'text')),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
}

/** Ce qu'envoie le formulaire d'une Relation ; l'autre Fiche (`toEntryId`) n'est choisie qu'à la création. */
export function readRelationForm(form: FormData) {
	return {
		label: field(form, 'label'),
		inverseLabel: field(form, 'inverseLabel'),
		toEntryId: field(form, 'toEntryId'),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
}

/**
 * Le formulaire tel qu'envoyé, pour le réafficher : sans la confirmation de s'exclure,
 * que le Membre redonne s'il le faut.
 */
export function shownValues<V extends { confirmSelfExclusion: boolean }>({ confirmSelfExclusion: _, ...values }: V) {
	return values;
}
