import type { JSONContent } from '@tiptap/core';
import type { BoundFields, DatingFields } from './dating.ts';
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

/** Les champs d'une borne de la Datation (`DatingField`) : `debut` ou `fin`. */
function readBoundFields(form: FormData, prefix: 'debut' | 'fin'): BoundFields {
	return {
		year: field(form, `${prefix}Annee`),
		month: field(form, `${prefix}Mois`),
		day: field(form, `${prefix}Jour`),
		approximate: form.has(`${prefix}Vers`)
	};
}

/** Les champs de la Datation (`DatingField`), tels que tapés. */
export function readDatingFields(form: FormData): DatingFields {
	return { form: field(form, 'datation'), start: readBoundFields(form, 'debut'), end: readBoundFields(form, 'fin') };
}

/** Ce qu'envoie le formulaire d'une Fiche. */
export function readEntryForm(form: FormData) {
	return {
		name: field(form, 'name'),
		kindId: field(form, 'kindId'),
		newKind: field(form, 'newKind'),
		dating: readDatingFields(form),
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
		kindId: field(form, 'kindId'),
		newKind: field(form, 'newKind'),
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

/** Le préfixe des champs d'une ligne corrigée (`CorrectionForm`) : `ligne:` suivi de son identifiant. */
export const correctionLinePrefix = 'ligne:';

/**
 * Ce qu'envoie le formulaire « Corriger » (téléphone) : le texte tel qu'ouvert, avec les
 * passages ajoutés (`text`), et chaque ligne corrigée en texte simple, par identifiant.
 * Pour une Note, ses titre et Type (tel qu'ouvert) ; pour une Fiche, ses nom, Type et Alias tels qu'ouverts.
 * Jamais de Visibilité ni de Datation : elles ne changent pas sur téléphone.
 */
export function readCorrectionForm(form: FormData) {
	const lines: Record<string, string> = {};
	for (const [key, value] of form) {
		if (key.startsWith(correctionLinePrefix)) lines[key.slice(correctionLinePrefix.length)] = String(value);
	}
	return {
		text: parseText(field(form, 'text')),
		lines,
		title: field(form, 'title'),
		name: field(form, 'name'),
		kindId: field(form, 'kindId'),
		aliases: form.getAll('alias').map(String),
		/** Les passages ajoutés par « Restreindre », pour qu'ils restent annulables après un refus. */
		added: form.getAll('ajoute').map(String),
		...readSavedFrom(form)
	};
}

/** Ce qu'envoie le panneau des réglages de la Frise (MJ) : les libellés d'ère et la Date en cours, tels que tapés. */
export function readTimelineSettingsForm(form: FormData): {
	eraLabels: { positive: string; negative: string };
	currentDate: BoundFields;
} {
	return {
		eraLabels: { positive: field(form, 'ereApres'), negative: field(form, 'ereAvant') },
		// La Date en cours n'est jamais « vers ».
		currentDate: {
			year: field(form, 'dateAnnee'),
			month: field(form, 'dateMois'),
			day: field(form, 'dateJour'),
			approximate: false
		}
	};
}
