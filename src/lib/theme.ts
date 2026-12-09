// Le thème clair ou sombre : il suit l'appareil, sauf si la personne en a choisi un dans ce
// navigateur (bouton de l'en-tête). Le choix est gardé dans le stockage local et posé sur
// `<html data-theme>` avant l'affichage (`app.html`), pour éviter un éclair de l'autre thème.

export type Theme = 'clair' | 'sombre';

/** La clé du choix dans le stockage local ; `app.html` la lit aussi, avant l'affichage. */
export const themeKey = 'entremondes:theme';

export function isTheme(value: unknown): value is Theme {
	return value === 'clair' || value === 'sombre';
}

/** Le thème choisi dans ce navigateur, ou `null` s'il suit l'appareil. */
export function readTheme(storage: Storage): Theme | null {
	try {
		const value = storage.getItem(themeKey);
		return isTheme(value) ? value : null;
	} catch {
		return null;
	}
}

/**
 * Passe à l'autre thème. Si c'est celui de l'appareil, le navigateur ne garde plus de choix :
 * la page suit de nouveau l'appareil, même quand son réglage changera.
 */
export function toggleTheme(storage: Storage, shown: Theme, device: Theme): Theme | null {
	const next: Theme = shown === 'sombre' ? 'clair' : 'sombre';
	try {
		if (next === device) storage.removeItem(themeKey);
		else storage.setItem(themeKey, next);
	} catch {
		// Stockage refusé (navigation privée) : le thème change pour cette page seulement.
	}
	return next === device ? null : next;
}
