import type { AddKindResult, SaveEntryResult } from './server/world-gateway.ts';
import type { DatingProblem } from './dating.ts';
import { goneMessage } from './gone.ts';
import { kindProblems } from './kinds.ts';

type Problem<R> = Exclude<Extract<R, { problem: string }>['problem'], 'not-found'>;

/** Les messages des refus d'une Datation, que l'aperçu du formulaire montre aussi. */
export const datingProblems = {
	'invalid-dating': "La Datation n'a pas pu être lue ; réessaie.",
	'dating-year-invalid': "Donne l'année de la Datation : un nombre entier, négatif ou nul s'il le faut.",
	'dating-month-invalid': 'Choisis un mois de janvier à décembre.',
	'dating-day-without-month': 'Un jour ne va pas sans son mois : choisis le mois, ou retire le jour.',
	'dating-day-invalid': "Ce jour n'existe pas dans ce mois.",
	'dating-end-before-start': 'La fin de la période vient avant son début.'
} as const satisfies Record<DatingProblem, string>;

/** Les messages des refus d'une Fiche et d'un nouveau Type. */
export const entryProblems = {
	'unknown-revision': "Cette page n'est plus à jour : rouvre-la pour modifier.",
	gone: goneMessage('la Fiche'),
	'entry-name-required': 'Donne un nom à la Fiche.',
	'kind-required': 'Choisis le Type de la Fiche.',
	'invalid-text': "Le texte n'a pas pu être lu ; réessaie.",
	'invalid-visibility': 'Choisis qui peut voir la Fiche.',
	'self-exclusion-unconfirmed': 'Avec cette Visibilité, tu ne verras plus la Fiche : coche la case pour confirmer.',
	...datingProblems,
	...kindProblems
} as const satisfies Record<Problem<SaveEntryResult> | Problem<AddKindResult> | 'gone', string>;
