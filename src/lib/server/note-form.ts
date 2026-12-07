import { redirect } from '@sveltejs/kit';
import { readNoteForm, shownValues } from '../form-values.ts';
import { gateway } from './app.ts';
import { refusedSave } from './form-fields.ts';
import type { Account, NoteInput, SavedFrom, SaveNoteResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Note, nouvelle ou modifiée : enregistre par `save` et
 * mène à la Note, ou à la liste des Notes si le Membre s'en est exclu. Un refus ou un
 * Conflit réaffiche le formulaire tel qu'envoyé, son texte déjà lu (`null` s'il est
 * illisible) ; « introuvable » le réaffiche aussi (`gone`), sans rien dire de qui voit la Note.
 */
export async function submitNoteForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: NoteInput & SavedFrom) => SaveNoteResult
) {
	const values = readNoteForm(await request.formData());
	const result = save(values);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shownValues(values));
	const stillVisible = gateway.openNote(account, worldId, result.noteId);
	redirect(303, `/mondes/${worldId}/notes${stillVisible ? `/${result.noteId}` : ''}`);
}
