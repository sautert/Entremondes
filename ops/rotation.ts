/** Le nombre de jours, puis de semaines, dont on garde une copie. */
export const dailyCopies = 7;
export const weeklyCopies = 4;

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

/** La semaine, du lundi au dimanche, désignée par son lundi. */
const weekKey = (date: Date) => {
	const daysSinceMonday = (date.getDay() + 6) % 7;
	return dayKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday));
};

/** La dernière copie de chacune des `count` dernières périodes qui en ont une. */
function latestPerPeriod(newestFirst: Date[], key: (date: Date) => string, count: number) {
	const kept = new Map<string, Date>();
	for (const date of newestFirst) {
		const period = key(date);
		if (kept.has(period)) continue;
		if (kept.size === count) break;
		kept.set(period, date);
	}
	return [...kept.values()];
}

/**
 * Les copies à garder parmi `copies` : la dernière de chacun des 7 derniers jours qui en
 * ont une, et la dernière de chacune des 4 dernières semaines (du lundi au dimanche) qui
 * en ont une. Comme on compte les périodes qui ont une copie, un PC resté éteint ne fait
 * pas disparaître les anciennes. Les jours sont ceux de l'heure locale du PC.
 */
export function copiesToKeep(copies: Date[]): Date[] {
	const newestFirst = [...copies].sort((a, b) => b.getTime() - a.getTime());
	const kept = new Set([
		...latestPerPeriod(newestFirst, dayKey, dailyCopies),
		...latestPerPeriod(newestFirst, weekKey, weeklyCopies)
	]);
	return newestFirst.filter((date) => kept.has(date));
}
