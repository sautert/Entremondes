import type { SaveNoteResult } from './server/world-gateway.ts';
import { goneMessage } from './gone.ts';

type Problem = Exclude<Extract<SaveNoteResult, { problem: string }>['problem'], 'not-found'>;

/** Les messages des refus d'une Note. */
export const noteProblems = {
	'unknown-revision': "Cette page n'est plus à jour : rouvre-la pour modifier.",
	gone: goneMessage('la Note'),
	'note-title-required': 'Donne un titre à la Note.',
	'invalid-text': "Le texte n'a pas pu être lu ; réessaie.",
	'invalid-visibility': 'Choisis qui peut voir la Note.',
	'self-exclusion-unconfirmed': 'Avec cette Visibilité, tu ne verras plus la Note : coche la case pour confirmer.'
} as const satisfies Record<Problem | 'gone', string>;
