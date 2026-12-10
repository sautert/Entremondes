// La page Frise (spec Frise) : ses ancres, la ligne de la Date en cours
// et le filtre de période. Pur.
import { compareBounds, typedInteger, type Dating, type DatingBound } from './dating.ts';

/** L'ancre d'un fait sur la page Frise, pour y renvoyer depuis sa Fiche. */
export function factAnchor(entryId: string): string {
	return `fait-${entryId}`;
}

/** Le filtre de période de la Frise, en années : `null` laisse la borne ouverte. */
export interface PeriodFilter {
	from: number | null;
	to: number | null;
}

/**
 * Une Datation recoupe-t-elle la période ? Un instant y tombe, une période la chevauche,
 * une période en cours commence au plus tard à sa fin. Le « vers » ne compte pas.
 */
export function overlaps(dating: Dating, { from, to }: PeriodFilter): boolean {
	const start = dating.start.year;
	const end = dating.form === 'period' ? dating.end.year : dating.form === 'instant' ? start : Infinity;
	return (to === null || start <= to) && (from === null || end >= from);
}

/** Le filtre de période lu dans l'adresse (`?de=<année>&a=<année>`) ; une valeur non entière est ignorée. */
export function periodFilter(params: URLSearchParams): PeriodFilter {
	const year = (name: string) => typedInteger(params.get(name) ?? '');
	return { from: year('de'), to: year('a') };
}

/** Une ligne de la Frise : un fait, ou la ligne « Aujourd'hui » de la Date en cours du Monde. */
export type TimelineRow<Fact> = { kind: 'fact'; fact: Fact } | { kind: 'today'; bound: DatingBound };

/**
 * Les lignes de la Frise : des faits déjà triés, et la Date en cours (si elle est réglée) à
 * son rang, après les faits du même rang, avant ceux qui viennent après.
 */
export function withCurrentDate<Fact>(
	facts: Fact[],
	startOf: (fact: Fact) => DatingBound,
	currentDate: DatingBound | null
): TimelineRow<Fact>[] {
	const rows = facts.map((fact): TimelineRow<Fact> => ({ kind: 'fact', fact }));
	if (!currentDate) return rows;
	const after = facts.findIndex((fact) => compareBounds(startOf(fact), currentDate) > 0);
	const at = after === -1 ? facts.length : after;
	return [...rows.slice(0, at), { kind: 'today', bound: currentDate }, ...rows.slice(at)];
}

/** La Date en cours si la période filtrée la contient (comme un instant), sinon `null`. */
export function currentDateWithin(currentDate: DatingBound | null, period: PeriodFilter): DatingBound | null {
	return currentDate && overlaps({ form: 'instant', start: currentDate }, period) ? currentDate : null;
}
