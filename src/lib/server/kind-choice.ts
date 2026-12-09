import { error } from '@sveltejs/kit';
import { newKindChoice } from '../kinds.ts';
import { shownValues } from '../form-values.ts';
import { refusedSave } from './form-fields.ts';
import type { AddKindResult } from './world-gateway.ts';

/** Ce qu'envoie un formulaire à Type, de Fiche ou de Note. */
interface KindFields {
	kindId: string;
	/** Le nom du nouveau Type, si le Membre a choisi « Nouveau Type… ». */
	newKind: string;
	confirmSelfExclusion: boolean;
}

/**
 * Le Type d'un formulaire de Fiche ou de Note, avant de l'enregistrer : si le Membre a
 * demandé un nouveau Type, l'ajoute d'abord par `addKind` (à la liste des Fiches ou à celle
 * des Notes) et le choisit. Un refus réaffiche le formulaire tel qu'envoyé (`refused`).
 * `stillThere` à `false` : l'élément n'est plus là pour le Membre, et rien ne s'écrit, pas
 * même le nouveau Type.
 */
export function chooseKind<V extends KindFields>(
	values: V,
	stillThere: boolean,
	addKind: (input: { name: string }) => AddKindResult
) {
	if (!stillThere) return { refused: refusedSave({ problem: 'not-found' as const }, shownValues(values)) };
	if (values.kindId !== newKindChoice) return { values };
	const added = addKind({ name: values.newKind });
	if ('problem' in added) {
		if (added.problem === 'not-found') error(404, 'Introuvable');
		return { refused: refusedSave(added, shownValues(values)) };
	}
	return { values: { ...values, kindId: added.kindId, newKind: '' } };
}
