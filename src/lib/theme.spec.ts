import { describe, expect, it } from 'vitest';
import { readTheme, themeKey, toggleTheme } from './theme.ts';

function memoryStorage(): Storage {
	const items = new Map<string, string>();
	return {
		get length() {
			return items.size;
		},
		key: (i) => [...items.keys()][i] ?? null,
		getItem: (k) => items.get(k) ?? null,
		setItem: (k, v) => void items.set(k, String(v)),
		removeItem: (k) => void items.delete(k),
		clear: () => items.clear()
	};
}

describe('le thème', () => {
	it("suit l'appareil tant que rien n'est choisi", () => {
		expect(readTheme(memoryStorage())).toBeNull();
	});

	it("garde le thème choisi quand il diffère de celui de l'appareil", () => {
		const storage = memoryStorage();
		expect(toggleTheme(storage, 'clair', 'clair')).toBe('sombre');
		expect(readTheme(storage)).toBe('sombre');
	});

	it("revenir au thème de l'appareil efface le choix", () => {
		const storage = memoryStorage();
		storage.setItem(themeKey, 'sombre');
		expect(toggleTheme(storage, 'sombre', 'clair')).toBeNull();
		expect(readTheme(storage)).toBeNull();
	});

	it('ignore une valeur inconnue', () => {
		const storage = memoryStorage();
		storage.setItem(themeKey, 'violet');
		expect(readTheme(storage)).toBeNull();
	});
});
