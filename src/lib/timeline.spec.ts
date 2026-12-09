import { describe, expect, it } from 'vitest';
import type { Dating, DatingBound } from './dating.ts';
import {
	byCentury,
	centuryLabel,
	currentDateWithin,
	factAnchor,
	overlaps,
	periodFilter,
	withCurrentDate
} from './timeline.ts';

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

describe('le filtre de période de la Frise', () => {
	const bound = (year: number, approximate = false): DatingBound => ({ year, month: null, day: null, approximate });
	const instant = (year: number, approximate = false): Dating => ({ form: 'instant', start: bound(year, approximate) });
	const period = (from: number, to: number): Dating => ({ form: 'period', start: bound(from), end: bound(to) });
	const ongoing = (from: number): Dating => ({ form: 'ongoing', start: bound(from) });

	it('garde un instant dont l’année est dans l’intervalle, bornes comprises', () => {
		const filter = { from: 300, to: 399 };
		expect(overlaps(instant(299), filter)).toBe(false);
		expect(overlaps(instant(300), filter)).toBe(true);
		expect(overlaps(instant(399), filter)).toBe(true);
		expect(overlaps(instant(400), filter)).toBe(false);
	});

	it('garde une période qui chevauche l’intervalle', () => {
		const filter = { from: 300, to: 399 };
		expect(overlaps(period(250, 299), filter)).toBe(false);
		expect(overlaps(period(250, 300), filter)).toBe(true);
		expect(overlaps(period(250, 450), filter)).toBe(true);
		expect(overlaps(period(320, 340), filter)).toBe(true);
		expect(overlaps(period(399, 450), filter)).toBe(true);
		expect(overlaps(period(400, 450), filter)).toBe(false);
	});

	it('garde une période en cours qui commence au plus tard à la fin de l’intervalle', () => {
		const filter = { from: 300, to: 399 };
		expect(overlaps(ongoing(100), filter)).toBe(true);
		expect(overlaps(ongoing(399), filter)).toBe(true);
		expect(overlaps(ongoing(400), filter)).toBe(false);
	});

	it('laisse ouverte une borne absente', () => {
		expect(overlaps(instant(-5000), { from: null, to: 0 })).toBe(true);
		expect(overlaps(instant(1), { from: null, to: 0 })).toBe(false);
		expect(overlaps(instant(9000), { from: 612, to: null })).toBe(true);
		expect(overlaps(period(100, 611), { from: 612, to: null })).toBe(false);
		expect(overlaps(instant(-120), { from: null, to: null })).toBe(true);
	});

	it('ne tient pas compte du « vers »', () => {
		expect(overlaps(instant(299, true), { from: 300, to: 399 })).toBe(false);
		expect(overlaps(instant(300, true), { from: 300, to: 399 })).toBe(true);
	});
});

describe('l’adresse du filtre de période', () => {
	const read = (query: string) => periodFilter(new URLSearchParams(query));

	it('lit ?de= et ?a=, chacune facultative', () => {
		expect(read('de=200&a=399')).toEqual({ from: 200, to: 399 });
		expect(read('de=-120')).toEqual({ from: -120, to: null });
		expect(read('a=0')).toEqual({ from: null, to: 0 });
		expect(read('')).toEqual({ from: null, to: null });
	});

	it('ignore une valeur qui n’est pas un entier, comme si elle était absente', () => {
		expect(read('de=abc&a=3.5')).toEqual({ from: null, to: null });
		expect(read('de=&a=1e3')).toEqual({ from: null, to: null });
		expect(read('de=%20312%20')).toEqual({ from: 312, to: null });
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
	const lines = (rows: ({ kind: 'fact'; fact: { name: string } } | { kind: 'today' })[]) =>
		rows.map((r) => (r.kind === 'today' ? 'Aujourd’hui' : r.fact.name));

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
		expect(rows[4]).toEqual({ kind: 'today', bound: at(612, 5, 12) });
		expect(rows[3]).toEqual({ kind: 'fact', fact: facts[3] });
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

describe('la Date en cours sous le filtre de période', () => {
	const today = { year: 612, month: 5, day: 12, approximate: false };

	it('n’apparaît que si son année est dans la période', () => {
		expect(currentDateWithin(today, { from: 600, to: 699 })).toEqual(today);
		expect(currentDateWithin(today, { from: 612, to: null })).toEqual(today);
		expect(currentDateWithin(today, { from: null, to: 611 })).toBeNull();
		expect(currentDateWithin(today, { from: 613, to: null })).toBeNull();
	});

	it('reste absente sans Date en cours', () => {
		expect(currentDateWithin(null, { from: null, to: null })).toBeNull();
	});
});
