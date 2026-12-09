import { redirect } from '@sveltejs/kit';
import { datingFromFields } from '../dating.ts';
import { readEntryForm, shownValues } from '../form-values.ts';
import { gateway } from './app.ts';
import { refusedSave } from './form-fields.ts';
import { chooseKind } from './kind-choice.ts';
import type { Account, EntryInput, SavedFrom, SaveEntryResult } from './world-gateway.ts';

/**
 * L'action du formulaire d'une Fiche, nouvelle ou modifiée : prend son Type (`chooseKind`,
 * qui ajoute le nouveau Type demandé), puis enregistre par `save` et mène à la Fiche, ou à
 * la liste des Fiches si le Membre s'en est exclu. Un refus ou un Conflit réaffiche le
 * formulaire tel qu'envoyé ; « introuvable » le réaffiche aussi (`gone`), sans rien dire
 * de qui voit la Fiche.
 */
export async function submitEntryForm(
	request: Request,
	account: Account,
	worldId: string,
	save: (input: EntryInput & SavedFrom) => SaveEntryResult,
	stillThere = true
) {
	const chosen = chooseKind(readEntryForm(await request.formData()), stillThere, (input) =>
		gateway.addKind(account, worldId, input)
	);
	if ('refused' in chosen) return chosen.refused;
	const { values } = chosen;
	const result = save({
		name: values.name,
		kindId: values.kindId,
		aliases: values.aliases,
		dating: datingFromFields(values.dating),
		text: values.text,
		visibility: values.visibility,
		confirmSelfExclusion: values.confirmSelfExclusion,
		baseRevisionId: values.baseRevisionId,
		overRevisionId: values.overRevisionId
	});
	if ('conflict' in result || 'problem' in result) return refusedSave(result, shownValues(values));
	const stillVisible = gateway.openEntry(account, worldId, result.entryId);
	redirect(303, `/mondes/${worldId}/fiches${stillVisible ? `/${result.entryId}` : ''}`);
}
