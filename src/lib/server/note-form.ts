import { redirect } from '@sveltejs/kit';
import { readNoteForm, shownValues } from '../form-values.ts';
import { gateway } from './app.ts';
import { refusedSave } from './form-fields.ts';
import { chooseKind } from './kind-choice.ts';
import type { Account, NoteInput, SavedFrom, SaveNoteResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Note, nouvelle ou modifiée : prend son Type (`chooseKind`,
 * qui ajoute le nouveau Type de Note demandé), puis enregistre par `save` et mène à la
 * Note, ou à la liste des Notes si le Membre s'en est exclu. Un refus ou un Conflit
 * réaffiche le formulaire tel qu'envoyé, son texte déjà lu (`null` s'il est illisible) ;
 * « introuvable » le réaffiche aussi (`gone`), sans rien dire de qui voit la Note.
 */
export async function submitNoteForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: NoteInput & SavedFrom) => SaveNoteResult,
	stillThere = true
) {
	const chosen = chooseKind(readNoteForm(await request.formData()), stillThere, (input) =>
		gateway.addNoteKind(account, worldId, input)
	);
	if ('refused' in chosen) return chosen.refused;
	const { values } = chosen;
	const { newKind: _, ...input } = values;
	const result = save(input);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shownValues(values));
	const stillVisible = gateway.openNote(account, worldId, result.noteId);
	redirect(303, `/mondes/${worldId}/notes${stillVisible ? `/${result.noteId}` : ''}`);
}
