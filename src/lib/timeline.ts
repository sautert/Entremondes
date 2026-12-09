// La page Frise (spec Frise) : ses repères de siècle, ses ancres et la ligne de la Date en cours. Pur.
import { compareBounds, formatBound, noEraLabels, type DatingBound, type EraLabels } from './dating.ts';

/** Un siècle de la Frise : les années de `start` à `end`, et l'ancre de son repère. */
export interface Century {
	start: number;
	end: number;
	anchor: string;
}

function centuryOf(year: number): Century {
	const start = Math.floor(year / 100) * 100;
	return { start, end: start + 99, anchor: `siecle-${start < 0 ? `moins-${-start}` : start}` };
}

/**
 * Regroupe des lignes déjà triées sous le siècle de leur année (`yearOf`), dans l'ordre :
 * seuls les siècles qui ont une ligne ont un repère.
 */
export function byCentury<Row>(rows: Row[], yearOf: (row: Row) => number): { century: Century; rows: Row[] }[] {
	const sections: { century: Century; rows: Row[] }[] = [];
	for (const row of rows) {
		const century = centuryOf(yearOf(row));
		const last = sections.at(-1);
		if (last?.century.start === century.start) last.rows.push(row);
		else sections.push({ century, rows: [row] });
	}
	return sections;
}

/** Un repère de siècle tel qu'on le lit : « 300 – 399 », « -200 – -101 », « 200 av. C. – 101 av. C. ». */
export function centuryLabel({ start, end }: Century, eras: EraLabels = noEraLabels): string {
	const year = (y: number) => formatBound({ year: y, month: null, day: null, approximate: false }, eras);
	return `${year(start)} – ${year(end)}`;
}

/** L'ancre d'un fait sur la page Frise, pour y renvoyer depuis sa Fiche. */
export function factAnchor(entryId: string): string {
	return `fait-${entryId}`;
}

/** La ligne « Aujourd'hui » de la Frise : la Date en cours du Monde. */
export interface CurrentDateRow {
	currentDate: DatingBound;
}

/**
 * Insère la Date en cours (si elle est réglée) parmi des faits déjà triés, à son rang :
 * après les faits du même rang, avant ceux qui viennent après.
 */
export function withCurrentDate<Fact>(
	facts: Fact[],
	startOf: (fact: Fact) => DatingBound,
	currentDate: DatingBound | null
): (Fact | CurrentDateRow)[] {
	if (!currentDate) return facts;
	const after = facts.findIndex((fact) => compareBounds(startOf(fact), currentDate) > 0);
	const at = after === -1 ? facts.length : after;
	return [...facts.slice(0, at), { currentDate }, ...facts.slice(at)];
}
