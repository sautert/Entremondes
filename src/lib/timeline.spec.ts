import { describe, expect, it } from 'vitest';
import { byCentury, centuryLabel, factAnchor, withCurrentDate } from './timeline.ts';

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

	it('se lisent avec les libellés d’ère du Monde', () => {
		const [avant, apres] = byCentury([{ year: -120 }, { year: 312 }], (r) => r.year).map((s) => s.century);
		const eras = { positive: 'ap. C.', negative: 'av. C.' };

		expect(centuryLabel(avant, eras)).toBe('200 av. C. – 101 av. C.');
		expect(centuryLabel(apres, eras)).toBe('300 ap. C. – 399 ap. C.');
	});

	it("chaque fait a son ancre, celle qu'utilise le lien depuis sa Fiche", () => {
		expect(factAnchor('abc123')).toBe('fait-abc123');
	});
});

describe('la Date en cours sur la Frise', () => {
	const at = (year: number, month: number | null = null, day: number | null = null) => ({
		year,
		month,
		day,
		approximate: false
	});
	const facts = [
		{ name: 'La fondation', start: at(-120) },
		{ name: 'Le couronnement', start: at(612, 5) },
		{ name: 'Le traité', start: at(612, 5, 12) },
		{ name: 'La bataille', start: at(612, 5, 12) },
		{ name: 'La comète', start: at(700) }
	];
	const lines = (rows: ({ name: string } | { currentDate: unknown })[]) =>
		rows.map((r) => ('currentDate' in r ? 'Aujourd’hui' : r.name));

	it('se range à son rang, après les faits du même rang', () => {
		const rows = withCurrentDate(facts, (f) => f.start, at(612, 5, 12));

		expect(lines(rows)).toEqual([
			'La fondation',
			'Le couronnement',
			'Le traité',
			'La bataille',
			'Aujourd’hui',
			'La comète'
		]);
		expect(rows[4]).toEqual({ currentDate: at(612, 5, 12) });
	});

	it('une année seule vient en tête de son année, avant ses mois', () => {
		expect(lines(withCurrentDate(facts, (f) => f.start, at(612)))).toEqual([
			'La fondation',
			'Aujourd’hui',
			'Le couronnement',
			'Le traité',
			'La bataille',
			'La comète'
		]);
	});

	it('vient en dernier après tous les faits, ou seule sur une Frise vide', () => {
		expect(lines(withCurrentDate(facts, (f) => f.start, at(800))).at(-1)).toBe('Aujourd’hui');
		expect(lines(withCurrentDate([], (f: (typeof facts)[number]) => f.start, at(800)))).toEqual(['Aujourd’hui']);
	});

	it('sans Date en cours, les faits restent tels quels', () => {
		expect(lines(withCurrentDate(facts, (f) => f.start, null))).toEqual(facts.map((f) => f.name));
	});
});
