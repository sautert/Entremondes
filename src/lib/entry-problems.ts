import type { AddKindResult, SaveEntryResult } from './server/world-gateway.ts';
import { datingProblems } from './dating-problems.ts';
import { goneMessage } from './gone.ts';
import { kindProblems } from './kinds.ts';

type Problem<R> = Exclude<Extract<R, { problem: string }>['problem'], 'not-found'>;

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
