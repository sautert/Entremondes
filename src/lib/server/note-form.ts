import { fail, redirect } from '@sveltejs/kit';
import type { JSONContent } from '@tiptap/core';
import { gateway } from './app.ts';
import { parseText, readSavedFrom, readVisibilityFields } from './form-fields.ts';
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
	const form = await request.formData();
	const values = {
		title: String(form.get('title') ?? ''),
		text: parseText(String(form.get('text') ?? '')),
		...readVisibilityFields(form),
		...readSavedFrom(form)
	};
	const result = save(values);
	const { confirmSelfExclusion: _, ...rest } = values;
	const shown = { ...rest, text: rest.text as JSONContent | null };
	if ('conflict' in result) return fail(409, { conflict: result.conflict, values: shown });
	if ('problem' in result) {
		const problem = result.problem === 'not-found' ? ('gone' as const) : result.problem;
		return fail(problem === 'gone' ? 404 : 400, { problem, values: shown });
	}
	const stillVisible = gateway.openNote(account, worldId, result.noteId);
	redirect(303, `/mondes/${worldId}/notes${stillVisible ? `/${result.noteId}` : ''}`);
}
