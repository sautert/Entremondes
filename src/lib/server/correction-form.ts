import { redirect } from '@sveltejs/kit';
import { readCorrectionForm } from '../form-values.ts';
import { applyCorrection } from '../text/correction.ts';
import type { TextDocument } from '../text/document.ts';
import { gateway } from './app.ts';
import { refusedSave } from './form-fields.ts';
import type { Account } from './world-gateway.ts';

/**
 * Lit le formulaire « Corriger » et convertit la correction vers le même JSON que
 * l'éditeur : les lignes en texte simple reprennent leurs identifiants, et chaque `@Nom`
 * vise une Fiche que le Membre voit. `text` est `null` si le texte envoyé est illisible.
 */
async function readCorrection(request: Request, account: Account, worldId: string) {
	const { lines, ...values } = readCorrectionForm(await request.formData());
	const targets = gateway.mentionTargets(account, worldId) ?? [];
	const text = values.text && applyCorrection(values.text as TextDocument, lines, targets);
	return { ...values, text };
}

/**
 * L'action « Corriger » d'une Fiche (téléphone) : la même opération que sur ordinateur
 * (`saveEntry`), Conflit compris, sans toucher à la Visibilité. Nom, Type et Alias sont
 * envoyés tels qu'ouverts : la porte garde leurs valeurs courantes.
 */
export async function submitEntryCorrection(request: Request, account: Account, worldId: string, entryId: string) {
	const { title: _, ...values } = await readCorrection(request, account, worldId);
	const result = gateway.saveEntry(account, worldId, entryId, values);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, values);
	redirect(303, `/mondes/${worldId}/fiches/${entryId}`);
}

/**
 * L'action « Corriger » d'une Note (téléphone) : son titre et son texte, comme
 * `submitEntryCorrection` ; son Type est envoyé tel qu'ouvert.
 */
export async function submitNoteCorrection(request: Request, account: Account, worldId: string, noteId: string) {
	const { name: _n, aliases: _a, ...values } = await readCorrection(request, account, worldId);
	const result = gateway.saveNote(account, worldId, noteId, values);
	if ('conflict' in result || 'problem' in result) return refusedSave(result, values);
	redirect(303, `/mondes/${worldId}/notes/${noteId}`);
}
