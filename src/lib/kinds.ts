import type { AddKindResult, Kind } from './server/world-gateway.ts';

/** La valeur du choix « Nouveau Type… » dans la liste des Types d'une Fiche ou d'une Note. */
export const newKindChoice = 'nouveau';

/** La clé d'unicité d'un nom (Nom de Membre, Alias, Type) : la casse n'y compte pas. */
export function caseFreeKey(name: string) {
	return name.normalize('NFC').toLocaleLowerCase('fr');
}

/** Les Types de départ dont les Fiches peuvent avoir une Datation (spec Frise). */
const datableKinds = new Set(['Personnage', 'Événement'].map(caseFreeKey));

/**
 * Une Fiche de ce Type peut-elle avoir une Datation ? Seulement les Types « Personnage » et
 * « Événement » (casse ignorée) ; ni les autres Types de départ, ni ceux qu'un Monde ajoute.
 */
export function datableKind(kindName: string): boolean {
	return datableKinds.has(caseFreeKey(kindName));
}

/** Le Type « Événement » d'un Monde (casse ignorée), pour ajouter un fait depuis la Frise. */
export function eventKindId(kinds: Pick<Kind, 'id' | 'name'>[]): string | undefined {
	return kinds.find((k) => caseFreeKey(k.name) === caseFreeKey('Événement'))?.id;
}

/** Les messages des refus d'un nouveau Type, de Fiche ou de Note. */
export const kindProblems = {
	'kind-name-required': 'Donne un nom au nouveau Type.',
	'kind-name-taken': 'Ce Type existe déjà : choisis-le dans la liste.'
} as const satisfies Record<Exclude<Extract<AddKindResult, { problem: string }>['problem'], 'not-found'>, string>;

/**
 * Le Type demandé par l'adresse (`?type=<id>`), s'il est dans la liste `kinds` ; sinon
 * `undefined`, comme sans paramètre (un Type d'une autre liste, d'un autre Monde, ou rien de connu).
 */
export function kindIdFrom(url: URL, kinds: Kind[]): string | undefined {
	const kindId = url.searchParams.get('type');
	return kinds.find((k) => k.id === kindId)?.id;
}
