import type { SubmitFunction } from '$app/forms';
import { removeDraft, writeDraft, type LocalDraft } from './local-drafts.ts';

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

function formFields(form: HTMLFormElement): LocalDraft['fields'] {
	return [...new FormData(form)].flatMap(([name, value]) => (typeof value === 'string' ? [[name, value]] : []));
}

/**
 * Garde le formulaire comme brouillon local `key` dès que le Membre y change quelque
 * chose. « Annuler » (`a[data-discard-draft]`) l'efface : le Membre renonce à ses changements.
 */
export function localDraft(form: HTMLFormElement, key: string | undefined) {
	if (!key) return;
	let discarded = false;
	let pending: ReturnType<typeof setTimeout> | undefined;
	// Le formulaire tel qu'il s'ouvre, une fois l'éditeur monté : le garder tel quel n'apprendrait rien.
	let opened: string | undefined;
	const openedTimer = setTimeout(() => (opened = JSON.stringify(formFields(form))));

	// Après les mises à jour de la page : le champ caché de l'éditeur suit le texte un instant plus tard.
	const keep = () => {
		clearTimeout(pending);
		pending = setTimeout(() => {
			const fields = formFields(form);
			if (discarded || opened === undefined || JSON.stringify(fields) === opened) return;
			writeDraft(localStorage, key, fields);
		});
	};
	const discard = (event: Event) => {
		if (!(event.target instanceof Element) || !event.target.closest('a[data-discard-draft]')) return;
		discarded = true;
		clearTimeout(pending);
		removeDraft(localStorage, key);
	};
	const events = ['input', 'change', 'click'] as const;
	for (const type of events) form.addEventListener(type, keep);
	form.addEventListener('click', discard);
	return {
		destroy() {
			clearTimeout(openedTimer);
			clearTimeout(pending);
			for (const type of events) form.removeEventListener(type, keep);
			form.removeEventListener('click', discard);
		}
	};
}
