import { error, fail, redirect } from '@sveltejs/kit';
import type { JSONContent } from '@tiptap/core';
import { entryProblems, newKindChoice } from '../entry-problems.ts';
import type { Visibility, VisibilityLevel } from '../visibility.ts';
import { gateway } from './app.ts';
import type { Account, EntryInput, SaveEntryResult } from './world-gateway.ts';

/** Ce qu'envoie le formulaire d'une Fiche. */
interface EntryFormValues {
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
		// Le niveau est vérifié par la porte, qui refuse un niveau inconnu.
		visibility: {
			level: (field('visibility') || 'world') as VisibilityLevel,
			memberIds: form.getAll('chosenMember').map(String)
		},
		confirmSelfExclusion: form.has('confirmSelfExclusion')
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
 * Un refus qui réaffiche le formulaire tel qu'envoyé, son texte déjà lu ; un texte
 * illisible (`null`) laisse l'éditeur repartir du texte ouvert.
 */
function refused(problem: keyof typeof entryProblems, { text, ...values }: EntryFormValues) {
	return fail(400, { problem, values: { ...values, text: parseText(text) as JSONContent | null } });
}

/**
 * L'action du formulaire d'une Fiche, nouvelle ou modifiée : ajoute d'abord le nouveau
 * Type si le Membre en a demandé un, puis enregistre par `save` et mène à la Fiche, ou à
 * la liste des Fiches si le Membre s'en est exclu. Un refus réaffiche le formulaire tel
 * qu'envoyé ; « introuvable » devient une 404.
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
			return refused(added.problem, values);
		}
		values = { ...values, kindId: added.kindId, newKind: '' };
	}
	const result = save({
		name: values.name,
		kindId: values.kindId,
		aliases: values.aliases,
		text: parseText(values.text),
		visibility: values.visibility,
		confirmSelfExclusion: values.confirmSelfExclusion
	});
	if ('problem' in result) {
		if (result.problem === 'not-found') error(404, 'Introuvable');
		return refused(result.problem, values);
	}
	const stillVisible = gateway.openEntry(account, worldId, result.entryId);
	redirect(303, `/mondes/${worldId}/fiches${stillVisible ? `/${result.entryId}` : ''}`);
}
