const longDate = new Intl.DateTimeFormat('fr', { dateStyle: 'long' });

/** Une date telle qu'on la lit : « 21 mars 2026 ». */
export function formatDate(date: Date): string {
	return longDate.format(date);
}

const longDateTime = new Intl.DateTimeFormat('fr', { dateStyle: 'long', timeStyle: 'short' });

/** Une date et son heure, telles qu'on les lit : « 21 mars 2026 à 18:05 ». */
export function formatDateTime(date: Date): string {
	return longDateTime.format(date);
}
