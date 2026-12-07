// Le brouillon local : ce que le Membre est en train d'écrire, gardé dans son navigateur
// (stockage local) pour le retrouver après un plantage ou une coupure. Rien n'en part
// vers le serveur tant que le Membre n'a pas enregistré.

/** Un brouillon : les champs du formulaire tels qu'ils seraient envoyés, Version de départ comprise. */
export interface LocalDraft {
	/** Quand le brouillon a été gardé pour la dernière fois (ISO 8601). */
	savedAt: string;
	fields: [name: string, value: string][];
}

const prefix = 'entremondes:brouillon:';

/**
 * La clé d'un brouillon : par Monde, par Membre (le navigateur peut servir à plusieurs
 * comptes, et un brouillon peut contenir des passages restreints) et par élément :
 * `fiche/<id>`, `note/<id>`, `relation/<id>`, ou `nouvelle-fiche`, `nouvelle-note`.
 */
export function draftKey(worldId: string, memberId: string, item: string) {
	return `${prefix}${worldId}:${memberId}:${item}`;
}

export function readDraft(storage: Storage, key: string): LocalDraft | null {
	try {
		const draft = JSON.parse(storage.getItem(key) ?? 'null');
		return draft && Array.isArray(draft.fields) ? draft : null;
	} catch {
		return null;
	}
}

export function writeDraft(storage: Storage, key: string, fields: LocalDraft['fields'], now = new Date()) {
	try {
		storage.setItem(key, JSON.stringify({ savedAt: now.toISOString(), fields } satisfies LocalDraft));
	} catch {
		// Stockage plein ou refusé : on écrit sans filet, comme avant.
	}
}

export function removeDraft(storage: Storage, key: string) {
	storage.removeItem(key);
}

/** Efface tous les brouillons d'un Monde gardés dans ce navigateur, quel que soit le Membre. */
export function clearWorldDrafts(storage: Storage, worldId: string) {
	const worldPrefix = `${prefix}${worldId}:`;
	const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
		(key): key is string => key?.startsWith(worldPrefix) ?? false
	);
	for (const key of keys) storage.removeItem(key);
}

/** Le brouillon relu comme le formulaire qui l'a produit. */
export function draftFormData(draft: LocalDraft) {
	const form = new FormData();
	for (const [name, value] of draft.fields) form.append(name, value);
	return form;
}

/**
 * Les champs du formulaire à garder. Sans la Version courante vue lors d'un Conflit
 * (`overRevisionId`) : repris plus tard, le brouillon repart de sa seule Version de
 * départ, et un Conflit toujours là se montre de nouveau au lieu d'être écrasé sans choix.
 */
function formFields(form: HTMLFormElement): LocalDraft['fields'] {
	return [...new FormData(form)].flatMap(([name, value]) =>
		typeof value === 'string' && name !== 'overRevisionId' ? [[name, value] as [string, string]] : []
	);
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
