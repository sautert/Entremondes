import { describe, expect, it } from 'vitest';
import { copiesToKeep } from './rotation.ts';

/** Une date locale : décembre 2026, le 8 est un mardi. */
const at = (day: number, hour = 3, month = 11) => new Date(2026, month, day, hour);

const sorted = (dates: Date[]) => dates.map((d) => d.getTime()).sort((a, b) => a - b);

describe('copiesToKeep', () => {
	it('garde la dernière copie de chacun des 7 derniers jours qui en ont une', () => {
		const copies = [at(8), at(8, 14), at(7), at(6), at(5), at(4), at(3), at(2), at(2, 10)];

		const kept = copiesToKeep(copies);

		expect(sorted(kept)).toEqual(sorted([at(8, 14), at(7), at(6), at(5), at(4), at(3), at(2, 10)]));
	});

	it('garde en plus la dernière copie de chacune des 4 dernières semaines (lundi à dimanche) qui en ont une', () => {
		const november = Array.from({ length: 30 }, (_, i) => at(i + 1, 3, 10));
		const december = Array.from({ length: 8 }, (_, i) => at(i + 1));

		const kept = copiesToKeep([...november, ...december]);

		// Les 7 derniers jours, plus les dimanches 29 et 22 novembre, fins des semaines d'avant.
		// La semaine du 30 novembre finit au 6 décembre, déjà gardé ; celle du 7 décembre, au 8.
		expect(sorted(kept)).toEqual(
			sorted([at(2), at(3), at(4), at(5), at(6), at(7), at(8), at(29, 3, 10), at(22, 3, 10)])
		);
	});

	it('saute les semaines sans copie, quand le PC est resté éteint', () => {
		const lastWeek = [at(2), at(3), at(4), at(5), at(6), at(7), at(8)];
		const before = [at(10, 3, 10), at(20, 3, 9), at(1, 3, 9), at(1, 3, 8)];

		// Les semaines du 7 décembre et du 30 novembre, puis les deux dernières avant elles qui ont une copie.
		expect(sorted(copiesToKeep([...lastWeek, ...before]))).toEqual(
			sorted([...lastWeek, at(10, 3, 10), at(20, 3, 9)])
		);
	});
});
