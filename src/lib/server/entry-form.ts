import { error, fail, redirect } from '@sveltejs/kit';
import { newKindChoice } from '../entry-problems.ts';
import { gateway } from './app.ts';
import type { Account, EntryInput, SaveEntryResult } from './world-gateway.ts';

/** Ce que le formulaire renvoie quand il est refusé, pour le réafficher tel qu'envoyé. */
export interface EntryFormValues {
	name: string;
	kindId: string;
	newKind: string;
	aliases: string[];
	/** Le texte, JSON ProseMirror sérialisé par l'éditeur. */
	text: string;
}

function readEntryForm(form: FormData): EntryFormValues {
	const field = (name: string) => String(form.get(name) ?? '');
	return {
		name: field('name'),
		kindId: field('kindId'),
		newKind: field('newKind'),
		aliases: form.getAll('alias').map(String),
		text: field('text')
	};
}

function parseText(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/**
 * L'action du formulaire d'une Fiche, nouvelle ou modifiée : ajoute d'abord le nouveau
 * Type si le Membre en a demandé un, puis enregistre par `save` et mène à la Fiche.
 * Un refus réaffiche le formulaire tel qu'envoyé ; « introuvable » devient une 404.
 */
export async function submitEntryForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: EntryInput) => SaveEntryResult
) {
	let values = readEntryForm(await request.formData());
	if (values.kindId === newKindChoice) {
		const added = gateway.addKind(account, worldId, { name: values.newKind });
		if ('problem' in added) {
			if (added.problem === 'not-found') error(404, 'Introuvable');
			return fail(400, { problem: added.problem, values });
		}
		values = { ...values, kindId: added.kindId, newKind: '' };
	}
	const result = save({
		name: values.name,
		kindId: values.kindId,
		aliases: values.aliases,
		text: parseText(values.text)
	});
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		return fail(400, { problem: result.problem, values });
	}
	redirect(303, `/mondes/${worldId}/fiches/${result.entryId}`);
}
