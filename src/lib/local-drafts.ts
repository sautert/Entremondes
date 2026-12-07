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
