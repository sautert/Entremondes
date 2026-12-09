import { describe, expect, it } from 'vitest';
import {
	boundFields,
	boundFromFields,
	compareBounds,
	datingFields,
	datingFromFields,
	datingProblem,
	formatDating,
	type DatingBound
} from './dating.ts';

/** Une borne : `bound(312, 5, 3)` pour le 3 mai 312 ; `vers` pour une borne approximative. */
function bound(year: number, month: number | null = null, day: number | null = null, vers = false): DatingBound {
	return { year, month, day, approximate: vers };
}

describe("l'affichage d'une Datation", () => {
	it('un instant, au jour, au mois ou à l’année', () => {
		expect(formatDating({ form: 'instant', start: bound(312, 5, 3) })).toBe('3 mai 312');
		expect(formatDating({ form: 'instant', start: bound(312, 5) })).toBe('mai 312');
		expect(formatDating({ form: 'instant', start: bound(312) })).toBe('312');
	});

	it('le premier du mois : « 1er »', () => {
		expect(formatDating({ form: 'instant', start: bound(612, 1, 1) })).toBe('1er janvier 612');
	});

	it('une borne approximative : « vers »', () => {
		expect(formatDating({ form: 'instant', start: bound(250, null, null, true) })).toBe('vers 250');
	});

	it('une période, de son début à sa fin', () => {
		expect(formatDating({ form: 'period', start: bound(312), end: bound(340) })).toBe('312 – 340');
		expect(formatDating({ form: 'period', start: bound(250, null, null, true), end: bound(312, 5, 3) })).toBe(
			'vers 250 – 3 mai 312'
		);
	});

	it('une période en cours : « depuis »', () => {
		expect(formatDating({ form: 'ongoing', start: bound(312) })).toBe('depuis 312');
		expect(formatDating({ form: 'ongoing', start: bound(312, null, null, true) })).toBe('depuis environ 312');
	});

	it('sans libellé d’ère, une année négative garde son signe', () => {
		expect(formatDating({ form: 'instant', start: bound(-120) })).toBe('-120');
		expect(formatDating({ form: 'instant', start: bound(0, 2, 29) })).toBe('29 février 0');
	});

	it('avec des libellés d’ère : la valeur absolue de l’année, suivie du libellé de son côté', () => {
		const eras = { positive: 'ap. C.', negative: 'av. C.' };
		expect(formatDating({ form: 'instant', start: bound(-120) }, eras)).toBe('120 av. C.');
		expect(formatDating({ form: 'instant', start: bound(312, 5, 3) }, eras)).toBe('3 mai 312 ap. C.');
		expect(formatDating({ form: 'instant', start: bound(0) }, eras)).toBe('0 ap. C.');
		expect(formatDating({ form: 'period', start: bound(-250, null, null, true), end: bound(12) }, eras)).toBe(
			'vers 250 av. C. – 12 ap. C.'
		);
		expect(formatDating({ form: 'ongoing', start: bound(-5) }, eras)).toBe('depuis 5 av. C.');
	});

	it('avec un seul libellé d’ère, l’autre côté s’affiche comme sans libellé', () => {
		expect(formatDating({ form: 'instant', start: bound(-120) }, { positive: 'ap. C.', negative: null })).toBe('-120');
		expect(formatDating({ form: 'instant', start: bound(312) }, { positive: null, negative: 'av. C.' })).toBe('312');
		expect(formatDating({ form: 'instant', start: bound(-120) }, { positive: null, negative: 'av. C.' })).toBe(
			'120 av. C.'
		);
	});
});

describe('le rang de deux bornes', () => {
	/** Les bornes rangées par `compareBounds`, lues telles qu'on les affiche. */
	function ranked(...bounds: DatingBound[]) {
		return [...bounds].sort(compareBounds).map((b) => formatDating({ form: 'instant', start: b }));
	}

	it("par année, l'année seule en tête de son année, le mois seul en tête de son mois, puis par jour", () => {
		expect(ranked(bound(312, 5, 3), bound(313), bound(312, 5), bound(-40), bound(312, 4, 30), bound(312))).toEqual([
			'-40',
			'312',
			'30 avril 312',
			'mai 312',
			'3 mai 312',
			'313'
		]);
	});

	it('le « vers » ne change pas le rang', () => {
		expect(compareBounds(bound(250, null, null, true), bound(250))).toBe(0);
		expect(compareBounds(bound(312, 5, 3, true), bound(312, 5, 3))).toBe(0);
		expect(compareBounds(bound(250, null, null, true), bound(251))).toBeLessThan(0);
	});
});

describe('les refus d’une Datation', () => {
	it('une Datation bien formée passe, le 29 février compris', () => {
		expect(datingProblem({ form: 'instant', start: bound(312, 2, 29) })).toBeNull();
		expect(datingProblem({ form: 'ongoing', start: bound(-1200, 12, 31, true) })).toBeNull();
	});

	it('une forme inconnue', () => {
		expect(datingProblem({ form: 'siècle', start: bound(312) } as never)).toBe('invalid-dating');
	});

	it('une année absente ou qui n’est pas un entier', () => {
		expect(datingProblem({ form: 'instant', start: bound(NaN) })).toBe('dating-year-invalid');
		expect(datingProblem({ form: 'instant', start: bound(312.5) })).toBe('dating-year-invalid');
		expect(datingProblem({ form: 'period', start: bound(312), end: bound(NaN) })).toBe('dating-year-invalid');
	});

	it('un mois hors de janvier à décembre', () => {
		expect(datingProblem({ form: 'instant', start: bound(312, 13) })).toBe('dating-month-invalid');
		expect(datingProblem({ form: 'instant', start: bound(312, 0) })).toBe('dating-month-invalid');
	});

	it('un jour sans mois', () => {
		expect(datingProblem({ form: 'instant', start: bound(312, null, 3) })).toBe('dating-day-without-month');
	});

	it('un jour qui n’existe pas dans le mois', () => {
		expect(datingProblem({ form: 'instant', start: bound(312, 4, 31) })).toBe('dating-day-invalid');
		expect(datingProblem({ form: 'instant', start: bound(312, 2, 30) })).toBe('dating-day-invalid');
		expect(datingProblem({ form: 'instant', start: bound(312, 1, 0) })).toBe('dating-day-invalid');
	});

	it('une fin antérieure au début, comparées par leur rang', () => {
		expect(datingProblem({ form: 'period', start: bound(340), end: bound(312) })).toBe('dating-end-before-start');
		expect(datingProblem({ form: 'period', start: bound(312, 5), end: bound(312) })).toBe('dating-end-before-start');
		expect(datingProblem({ form: 'period', start: bound(312, 5), end: bound(312, 5, 1, true) })).toBeNull();
		expect(datingProblem({ form: 'period', start: bound(312, 5), end: bound(312, 5) })).toBeNull();
	});
});

describe('les champs de la Datation dans le formulaire', () => {
	const noBound = { year: '', month: '', day: '', approximate: false };

	it('aucune forme choisie : pas de Datation', () => {
		expect(datingFromFields({ form: '', start: { ...noBound, year: '312' }, end: noBound })).toBeNull();
	});

	it('se lisent en Datation : année, mois et jour facultatifs, « vers »', () => {
		expect(
			datingFromFields({
				form: 'period',
				start: { year: ' -250 ', month: '', day: '', approximate: true },
				end: { year: '312', month: '5', day: '3', approximate: false }
			})
		).toEqual({ form: 'period', start: bound(-250, null, null, true), end: bound(312, 5, 3) });
	});

	it('la fin ne compte que pour une période', () => {
		expect(
			datingFromFields({ form: 'ongoing', start: { ...noBound, year: '312' }, end: { ...noBound, year: '1' } })
		).toEqual({ form: 'ongoing', start: bound(312) });
	});

	it('une année absente ou qui n’est pas un entier se lit, puis se refuse', () => {
		for (const year of ['', '  ', '312,5', '3e2', 'douze']) {
			const dating = datingFromFields({ form: 'instant', start: { ...noBound, year }, end: noBound });
			expect(dating && datingProblem(dating)).toBe('dating-year-invalid');
		}
	});

	it('une Datation se remet en champs, et s’en relit à l’identique', () => {
		const guerre = { form: 'period', start: bound(-12, 5, 3, true), end: bound(340) } as const;
		expect(datingFields(guerre)).toEqual({
			form: 'period',
			start: { year: '-12', month: '5', day: '3', approximate: true },
			end: { year: '340', month: '', day: '', approximate: false }
		});
		expect(datingFromFields(datingFields(guerre))).toEqual(guerre);
		expect(datingFields(null)).toEqual({ form: '', start: noBound, end: noBound });
	});

	it('une borne seule (la Date en cours) se lit de ses champs, et s’y remet', () => {
		const typed = { year: ' 612 ', month: '5', day: '', approximate: false };
		expect(boundFromFields(typed)).toEqual(bound(612, 5));
		expect(boundFields(bound(612, 5))).toEqual({ ...typed, year: '612' });
		expect(boundFromFields({ ...typed, year: 'douze' }).year).toBeNaN();
	});
});
