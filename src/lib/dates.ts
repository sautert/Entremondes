const longDate = new Intl.DateTimeFormat('fr', { dateStyle: 'long' });

/** Une date telle qu'on la lit : « 21 mars 2026 ». */
export function formatDate(date: Date): string {
	return longDate.format(date);
}
