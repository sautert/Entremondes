import { describe, expect, it } from 'vitest';
import { clearWorldDrafts, draftKey, readDraft, writeDraft } from './local-drafts.ts';

/** Un stockage du navigateur, en mémoire. */
function memoryStorage(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		key: (i) => [...items.keys()][i] ?? null,
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => void items.set(key, value),
		removeItem: (key) => void items.delete(key),
		clear: () => items.clear()
	};
}

describe('brouillons locaux', () => {
	it("efface tous les brouillons d'un Monde, de tous ses Membres, sans toucher aux autres Mondes", () => {
		const storage = memoryStorage();
		const fields: [string, string][] = [['name', 'Bren le Vieux']];
		const marches = [
			draftKey('marches', 'tom', 'fiche/bren'),
			draftKey('marches', 'tom', 'nouvelle-note'),
			draftKey('marches', 'lea', 'note/seance-3')
		];
		const elsewhere = draftKey('autre-monde', 'tom', 'fiche/bren');
		for (const key of [...marches, elsewhere]) writeDraft(storage, key, fields);
		storage.setItem('autre-chose', 'garde-moi');

		clearWorldDrafts(storage, 'marches');

		for (const key of marches) expect(readDraft(storage, key)).toBeNull();
		expect(readDraft(storage, elsewhere)?.fields).toEqual(fields);
		expect(storage.getItem('autre-chose')).toBe('garde-moi');
	});

	it('garde un brouillon par Membre : un autre compte du même navigateur ne le retrouve pas', () => {
		const storage = memoryStorage();
		writeDraft(storage, draftKey('marches', 'tom', 'fiche/bren'), [['text', 'secret de Tom']]);

		expect(readDraft(storage, draftKey('marches', 'lea', 'fiche/bren'))).toBeNull();
	});
});
