import type { AddKindResult, EntryProblem } from './server/world-gateway.ts';

type KindProblem = Exclude<Extract<AddKindResult, { problem: string }>['problem'], 'not-found'>;

/** Les messages des refus d'une Fiche et d'un nouveau Type. */
export const entryProblems = {
	'entry-name-required': 'Donne un nom à la Fiche.',
	'kind-required': 'Choisis le Type de la Fiche.',
	'invalid-text': "Le texte n'a pas pu être lu ; réessaie.",
	'kind-name-required': 'Donne un nom au nouveau Type.',
	'kind-name-taken': 'Ce Type existe déjà : choisis-le dans la liste.'
} as const satisfies Record<EntryProblem | KindProblem, string>;

/** La valeur du choix « Nouveau Type… » dans la liste des Types d'une Fiche. */
export const newKindChoice = 'nouveau';
