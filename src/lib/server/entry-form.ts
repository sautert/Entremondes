import { error, redirect } from '@sveltejs/kit';
import type { JSONContent } from '@tiptap/core';
import { newKindChoice } from '../entry-problems.ts';
import type { Visibility } from '../visibility.ts';
import { gateway } from './app.ts';
import { parseText, readSavedFrom, readVisibilityFields, refusedSave } from './form-fields.ts';
import type { Account, EntryInput, SavedFrom, SaveEntryResult } from './world-gateway.ts';

/** Ce qu'envoie le formulaire d'une Fiche. */
interface EntryFormValues extends SavedFrom {
	name: string;
	kindId: string;
	newKind: string;
	aliases: string[];
	/** Le texte, JSON ProseMirror sérialisé par l'éditeur. */
	text: string;
	visibility: Visibility;
	confirmSelfExclusion: boolean;
}

function readEntryForm(form: FormData): EntryFormValues {
	const field = (name: string) => String(form.get(name) ?? '');
	return {
		name: field('name'),
		kindId: field('kindId'),
		newKind: field('newKind'),
		aliases: form.getAll('alias').map(String),
		text: field('text'),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
}

/** Le formulaire tel qu'envoyé, pour le réafficher, son texte déjà lu (`null` s'il est illisible). */
function shown({ text, confirmSelfExclusion: _, ...values }: EntryFormValues) {
	return { ...values, text: parseText(text) as JSONContent | null };
}


/**
 * L'action du formulaire d'une Fiche, nouvelle ou modifiée : ajoute d'abord le nouveau
 * Type si le Membre en a demandé un, puis enregistre par `save` et mène à la Fiche, ou à
 * la liste des Fiches si le Membre s'en est exclu. Un refus ou un Conflit réaffiche le
 * formulaire tel qu'envoyé ; « introuvable » le réaffiche aussi (`gone`), sans rien dire
 * de qui voit la Fiche. `stillThere` à `false` : la Fiche n'est plus là pour le Membre,
 * et rien ne s'écrit, pas même le nouveau Type.
 */
export async function submitEntryForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: EntryInput & SavedFrom) => SaveEntryResult,
	stillThere = true
) {
	let values = readEntryForm(await request.formData());
	if (!stillThere) return refusedSave({ problem: 'not-found' as const }, shown(values));
	if (values.kindId === newKindChoice) {
		const added = gateway.addKind(account, worldId, { name: values.newKind });
		if ('problem' in added) {
			if (added.problem === 'not-found') error(404, 'Introuvable');
			return refusedSave(added, shown(values));
		}
		values = { ...values, kindId: added.kindId, newKind: '' };
	}
	const result = save({
		name: values.name,
		kindId: values.kindId,
		aliases: values.aliases,
		text: parseText(values.text),
		visibility: values.visibility,
		confirmSelfExclusion: values.confirmSelfExclusion,
		baseRevisionId: values.baseRevisionId,
		overRevisionId: values.overRevisionId
	});
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shown(values));
	const stillVisible = gateway.openEntry(account, worldId, result.entryId);
	redirect(303, `/mondes/${worldId}/fiches${stillVisible ? `/${result.entryId}` : ''}`);
}
