import { describe, expect, it } from 'vitest';
import { byCentury, centuryLabel, factAnchor } from './timeline.ts';

describe('les repères de siècle de la Frise', () => {
	it('regroupent les lignes déjà triées sous le siècle de leur année, sans siècle vide', () => {
		const rows = [
			{ year: -120 },
			{ year: -1 },
			{ year: 0 },
			{ year: 250 },
			{ year: 299 },
			{ year: 312 },
			{ year: 612 }
		];

		const sections = byCentury(rows, (r) => r.year);

		expect(sections.map((s) => [s.century.start, s.rows.map((r) => r.year)])).toEqual([
			[-200, [-120]],
			[-100, [-1]],
			[0, [0]],
			[200, [250, 299]],
			[300, [312]],
			[600, [612]]
		]);
	});

	it('se lisent par leurs années et ont chacun une ancre', () => {
		const [avant, apres] = byCentury([{ year: -120 }, { year: 312 }], (r) => r.year).map((s) => s.century);

		expect(centuryLabel(avant)).toBe('-200 – -101');
		expect(centuryLabel(apres)).toBe('300 – 399');
		expect(avant.anchor).toBe('siecle-moins-200');
		expect(apres.anchor).toBe('siecle-300');
	});

	it("chaque fait a son ancre, celle qu'utilise le lien depuis sa Fiche", () => {
		expect(factAnchor('abc123')).toBe('fait-abc123');
	});
});
