/**
 * Les Couleurs de Monde qu'un Membre peut choisir, pour lui seul, afin de reconnaître ses Mondes.
 * Une palette fixe plutôt qu'une couleur libre : chaque teinte est vérifiée pour rester lisible,
 * en texte sur fond clair comme en fond sous du texte blanc (contraste d'au moins 7:1,
 * `world-colors.spec.ts`), et sa teinte douce sert de fond derrière du texte foncé.
 * En thème sombre, `darkStrong` est une teinte claire de la même couleur (texte sur fond sombre,
 * fond sous du texte sombre) et `darkSoft` une teinte sombre, fond derrière du texte clair.
 */
export const worldColors = {
	violet: { label: 'Violet', strong: '#5b3a85', soft: '#f3eef9', darkStrong: '#b49cd4', darkSoft: '#2a1c3b' },
	indigo: { label: 'Indigo', strong: '#3c3f9e', soft: '#eeeffb', darkStrong: '#9fa1db', darkSoft: '#1c1d3b' },
	bleu: { label: 'Bleu', strong: '#1d4f8c', soft: '#e8f0fa', darkStrong: '#8db3e2', darkSoft: '#1c2a3b' },
	sarcelle: { label: 'Sarcelle', strong: '#0d5c5c', soft: '#e3f3f2', darkStrong: '#8de2e2', darkSoft: '#1c3b3b' },
	vert: { label: 'Vert', strong: '#2a5a2a', soft: '#e9f3e8', darkStrong: '#9ed29e', darkSoft: '#1c3b1c' },
	olive: { label: 'Olive', strong: '#4e5214', soft: '#f1f2e1', darkStrong: '#dde28d', darkSoft: '#393b1c' },
	ambre: { label: 'Ambre', strong: '#6e4300', soft: '#faf0df', darkStrong: '#e2c18d', darkSoft: '#3b2f1c' },
	rouille: { label: 'Rouille', strong: '#87330f', soft: '#fbebe3', darkStrong: '#e2a68d', darkSoft: '#3b251c' },
	rouge: { label: 'Rouge', strong: '#8a1c31', soft: '#fae7ea', darkStrong: '#e28d9d', darkSoft: '#3b1c22' },
	prune: { label: 'Prune', strong: '#7f2259', soft: '#f8e7f1', darkStrong: '#e18ebf', darkSoft: '#3b1c2e' },
	ardoise: { label: 'Ardoise', strong: '#3b4859', soft: '#edf0f4', darkStrong: '#a9b6c6', darkSoft: '#232a34' }
} as const;

/** Le fond le plus sombre du thème sombre (`--bg`) : le texte posé sur une Couleur sombre. */
export const darkText = '#121014';

export type WorldColor = keyof typeof worldColors;

/** La Couleur d'un Monde tant que le Membre n'en a pas choisi. */
export const defaultWorldColor: WorldColor = 'violet';

export function isWorldColor(value: unknown): value is WorldColor {
	return typeof value === 'string' && Object.hasOwn(worldColors, value);
}

/**
 * Les variables CSS qui donnent au Monde sa Couleur, à poser sur l'élément qui l'englobe :
 * `light-dark()` choisit la teinte du thème en cours (`color-scheme`, `app.css`), et
 * `--on-world` est la couleur du texte posé sur la Couleur.
 */
export function worldColorStyle(color: WorldColor) {
	const { strong, soft, darkStrong, darkSoft } = worldColors[color];
	return (
		`--world: light-dark(${strong}, ${darkStrong}); --world-soft: light-dark(${soft}, ${darkSoft}); ` +
		`--on-world: light-dark(#ffffff, ${darkText});`
	);
}
