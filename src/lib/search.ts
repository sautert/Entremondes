// Ce que le navigateur sait de la recherche : la forme des résultats, et quand chercher.

/** Un texte dont certains morceaux sont surlignés : les mots trouvés par la recherche. */
export type Highlighted = { text: string; match: boolean }[];

/** La liste déroulante paraît à partir de ce nombre de caractères tapés… */
export const minimumQueryLength = 2;
/** …après cette pause dans la frappe (ms). */
export const typingPause = 150;
/** Combien de résultats montre la liste déroulante. */
export const dropdownSize = 8;

/** Le texte tapé est-il assez long pour chercher ? */
export function isSearchable(query: string) {
	return query.trim().length >= minimumQueryLength;
}

/**
 * Un résultat de recherche. Une Fiche montre son nom, son Type, et l'Alias trouvé ou un
 * extrait du segment trouvé (`null` si c'est le nom qui a été trouvé) ; une Note, son titre, son Type,
 * sa date et un extrait du segment trouvé (`null` si seul le titre l'a été). La date est
 * une `Date`, ou un texte ISO une fois passée en JSON.
 */
export type SearchHit<When = Date> =
	| {
			type: 'entry';
			id: string;
			name: Highlighted;
			kind: { id: string; name: string };
			found: { alias: Highlighted } | { excerpt: Highlighted } | null;
	  }
	| {
			type: 'note';
			id: string;
			title: Highlighted;
			kind: { id: string; name: string };
			createdAt: When;
			excerpt: Highlighted | null;
	  };

/** Les résultats d'une recherche, pour un lecteur : les Fiches d'abord, puis les Notes. */
export interface SearchResults<When = Date> {
	/** Combien de résultats le lecteur a en tout, avant la limite. */
	total: number;
	hits: SearchHit<When>[];
}

/** L'adresse d'un résultat, dans le Monde `worldId`. */
export function hitHref(worldId: string, hit: SearchHit<unknown>) {
	return `/mondes/${worldId}/${hit.type === 'entry' ? 'fiches' : 'notes'}/${hit.id}`;
}

/** L'adresse de la page de résultats complète. */
export function resultsHref(worldId: string, query: string) {
	return `/mondes/${worldId}/recherche?q=${encodeURIComponent(query.trim())}`;
}
