import { error, fail, redirect } from '@sveltejs/kit';
import type { JSONContent } from '@tiptap/core';
import { gateway } from './app.ts';
import { parseText, readVisibilityFields } from './form-fields.ts';
import type { Account, NoteInput, SaveNoteResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Note, nouvelle ou modifiée : enregistre par `save` et
 * mène à la Note, ou à la liste des Notes si le Membre s'en est exclu. Un refus
 * réaffiche le formulaire tel qu'envoyé, son texte déjà lu (`null` s'il est illisible) ;
 * « introuvable » devient une 404.
 */
export async function submitNoteForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: NoteInput) => SaveNoteResult
) {
	const form = await request.formData();
	const values = {
		title: String(form.get('title') ?? ''),
		text: parseText(String(form.get('text') ?? '')),
		...readVisibilityFields(form)
	};
	const result = save(values);
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		const { confirmSelfExclusion: _, ...shown } = values;
		return fail(400, {
			problem: result.problem,
			values: { ...shown, text: shown.text as JSONContent | null }
		});
	}
	const stillVisible = gateway.openNote(account, worldId, result.noteId);
	redirect(303, `/mondes/${worldId}/notes${stillVisible ? `/${result.noteId}` : ''}`);
}
