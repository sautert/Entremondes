/**
 * Les Couleurs de Monde qu'un Membre peut choisir, pour lui seul, afin de reconnaître ses Mondes.
 * Une palette fixe plutôt qu'une couleur libre : chaque teinte est vérifiée pour rester lisible,
 * en texte sur fond clair comme en fond sous du texte blanc (contraste d'au moins 7:1,
 * `world-colors.spec.ts`), et sa teinte douce sert de fond derrière du texte foncé.
 */
export const worldColors = {
	violet: { label: 'Violet', strong: '#5b3a85', soft: '#f3eef9' },
	indigo: { label: 'Indigo', strong: '#3c3f9e', soft: '#eeeffb' },
	bleu: { label: 'Bleu', strong: '#1d4f8c', soft: '#e8f0fa' },
	sarcelle: { label: 'Sarcelle', strong: '#0d5c5c', soft: '#e3f3f2' },
	vert: { label: 'Vert', strong: '#2a5a2a', soft: '#e9f3e8' },
	olive: { label: 'Olive', strong: '#4e5214', soft: '#f1f2e1' },
	ambre: { label: 'Ambre', strong: '#6e4300', soft: '#faf0df' },
	rouille: { label: 'Rouille', strong: '#87330f', soft: '#fbebe3' },
	rouge: { label: 'Rouge', strong: '#8a1c31', soft: '#fae7ea' },
	prune: { label: 'Prune', strong: '#7f2259', soft: '#f8e7f1' },
	ardoise: { label: 'Ardoise', strong: '#3b4859', soft: '#edf0f4' }
} as const;

export type WorldColor = keyof typeof worldColors;

/** La Couleur d'un Monde tant que le Membre n'en a pas choisi. */
export const defaultWorldColor: WorldColor = 'violet';

export function isWorldColor(value: unknown): value is WorldColor {
	return typeof value === 'string' && Object.hasOwn(worldColors, value);
}

/** Les variables CSS qui donnent au Monde sa Couleur, à poser sur l'élément qui l'englobe. */
export function worldColorStyle(color: WorldColor) {
	const { strong, soft } = worldColors[color];
	return `--world: ${strong}; --world-soft: ${soft};`;
}
