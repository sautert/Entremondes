import { describe, expect, it } from 'vitest';
import { isWorldColor, worldColors } from './world-colors.ts';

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

describe('les Couleurs de Monde', () => {
	for (const [name, { strong, soft }] of Object.entries(worldColors)) {
		it(`${name} reste très lisible`, () => {
			expect(contrast(strong, '#ffffff')).toBeGreaterThanOrEqual(7);
			expect(contrast(strong, soft)).toBeGreaterThanOrEqual(6);
			expect(contrast(text, soft)).toBeGreaterThanOrEqual(12);
		});
	}

	it('seules les teintes de la palette sont des Couleurs', () => {
		expect(isWorldColor('vert')).toBe(true);
		expect(isWorldColor('#00ff00')).toBe(false);
		expect(isWorldColor('toString')).toBe(false);
		expect(isWorldColor(undefined)).toBe(false);
	});
});
