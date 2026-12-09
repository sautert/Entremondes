import { error, redirect } from '@sveltejs/kit';
import { newKindChoice } from '../entry-problems.ts';
import { readNoteForm, shownValues } from '../form-values.ts';
import { gateway } from './app.ts';
import { refusedSave } from './form-fields.ts';
import type { Account, NoteInput, SavedFrom, SaveNoteResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Note, nouvelle ou modifiée : ajoute d'abord le nouveau
 * Type de Note si le Membre en a demandé un, puis enregistre par `save` et mène à la
 * Note, ou à la liste des Notes si le Membre s'en est exclu. Un refus ou un Conflit
 * réaffiche le formulaire tel qu'envoyé, son texte déjà lu (`null` s'il est illisible) ;
 * « introuvable » le réaffiche aussi (`gone`), sans rien dire de qui voit la Note.
 * `stillThere` à `false` : la Note n'est plus là pour le Membre, et rien ne s'écrit, pas
 * même le nouveau Type.
 */
export async function submitNoteForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: NoteInput & SavedFrom) => SaveNoteResult,
	stillThere = true
) {
	let values = readNoteForm(await request.formData());
	if (!stillThere) return refusedSave({ problem: 'not-found' as const }, shownValues(values));
	if (values.kindId === newKindChoice) {
		const added = gateway.addNoteKind(account, worldId, { name: values.newKind });
		if ('problem' in added) {
			if (added.problem === 'not-found') error(404, 'Introuvable');
			return refusedSave(added, shownValues(values));
		}
		values = { ...values, kindId: added.kindId, newKind: '' };
	}
	const { newKind: _, ...input } = values;
	const result = save(input);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shownValues(values));
	const stillVisible = gateway.openNote(account, worldId, result.noteId);
	redirect(303, `/mondes/${worldId}/notes${stillVisible ? `/${result.noteId}` : ''}`);
}
