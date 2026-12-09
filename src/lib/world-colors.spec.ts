import { describe, expect, it } from 'vitest';
import { darkText, isWorldColor, worldColors } from './world-colors.ts';

/** Luminance relative WCAG d'une couleur `#rrggbb`. */
function luminance(hex: string) {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

const text = '#1c1a1f';
/** Le thème sombre (`app.css`) : texte, fond et surface. */
const dark = { text: '#ece8f0', bg: darkText, surface: '#1b181e' };

describe('les Couleurs de Monde', () => {
	for (const [name, { strong, soft }] of Object.entries(worldColors)) {
		it(`${name} reste très lisible`, () => {
			expect(contrast(strong, '#ffffff')).toBeGreaterThanOrEqual(7);
			expect(contrast(strong, soft)).toBeGreaterThanOrEqual(6);
			expect(contrast(text, soft)).toBeGreaterThanOrEqual(12);
		});

		it(`${name} reste très lisible en thème sombre`, () => {
			const { darkStrong, darkSoft } = worldColors[name as keyof typeof worldColors];
			expect(contrast(darkStrong, dark.bg)).toBeGreaterThanOrEqual(7);
			expect(contrast(darkStrong, dark.surface)).toBeGreaterThanOrEqual(7);
			expect(contrast(darkStrong, darkSoft)).toBeGreaterThanOrEqual(6);
			expect(contrast(dark.text, darkSoft)).toBeGreaterThanOrEqual(9);
		});
	}

	it('seules les teintes de la palette sont des Couleurs', () => {
		expect(isWorldColor('vert')).toBe(true);
		expect(isWorldColor('#00ff00')).toBe(false);
		expect(isWorldColor('toString')).toBe(false);
		expect(isWorldColor(undefined)).toBe(false);
	});
});
