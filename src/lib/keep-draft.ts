import type { SubmitFunction } from '$app/forms';
import { removeDraft } from './local-drafts.ts';

/**
 * L'envoi d'un formulaire de Fiche, de Note ou de Relation, sans recharger la page
 * (`use:enhance`). Après un refus ou un Conflit, les données de la page sont relues
 * (un nouveau Type, la Version courante). Pas si le texte a disparu pour le Membre
 * (`gone`) : sa page serait une 404, et ce qu'il a écrit doit rester sous ses yeux.
 * Un enregistrement réussi efface le brouillon local `draftKey`.
 */
export function keepDraft(draftKey?: string): SubmitFunction {
	return () => {
		return async ({ result, update }) => {
			if (draftKey && result.type === 'redirect') removeDraft(localStorage, draftKey);
			const gone = result.type === 'failure' && result.data?.problem === 'gone';
			await update({ refreshAll: !gone });
		};
	};
}
