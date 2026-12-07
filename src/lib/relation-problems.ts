import type { SaveRelationResult } from './server/world-gateway.ts';
import { goneMessage } from './gone.ts';

type Problem = Exclude<Extract<SaveRelationResult, { problem: string }>['problem'], 'not-found'>;

/** Les messages des refus d'une Relation. */
export const relationProblems = {
	'unknown-revision': "Cette page n'est plus à jour : rouvre-la pour modifier.",
	gone: goneMessage('la Relation'),
	'relation-label-required': 'Donne un libellé à la Relation.',
	'relation-same-entry': 'Choisis une autre Fiche que celle-ci.',
	'invalid-visibility': 'Choisis qui peut voir la Relation.',
	'self-exclusion-unconfirmed': 'Avec cette Visibilité, tu ne verras plus la Relation : coche la case pour confirmer.'
} as const satisfies Record<Problem | 'gone', string>;
