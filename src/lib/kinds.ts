import type { AddKindResult, Kind } from './server/world-gateway.ts';

/** La valeur du choix « Nouveau Type… » dans la liste des Types d'une Fiche ou d'une Note. */
export const newKindChoice = 'nouveau';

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
