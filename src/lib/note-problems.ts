import type { AddKindResult, SaveNoteResult } from './server/world-gateway.ts';
import { goneMessage } from './gone.ts';

type Problem<R> = Exclude<Extract<R, { problem: string }>['problem'], 'not-found'>;

/** Les messages des refus d'une Note et d'un nouveau Type de Note. */
export const noteProblems = {
	'unknown-revision': "Cette page n'est plus à jour : rouvre-la pour modifier.",
	gone: goneMessage('la Note'),
	'note-title-required': 'Donne un titre à la Note.',
	'kind-required': 'Choisis le Type de la Note.',
	'invalid-text': "Le texte n'a pas pu être lu ; réessaie.",
	'invalid-visibility': 'Choisis qui peut voir la Note.',
	'self-exclusion-unconfirmed': 'Avec cette Visibilité, tu ne verras plus la Note : coche la case pour confirmer.',
	'kind-name-required': 'Donne un nom au nouveau Type.',
	'kind-name-taken': 'Ce Type existe déjà : choisis-le dans la liste.'
} as const satisfies Record<Problem<SaveNoteResult> | Problem<AddKindResult> | 'gone', string>;
