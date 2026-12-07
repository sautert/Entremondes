import type { MemberNameProblem } from './server/world-gateway.ts';

/** Les messages des refus de Nom de Membre, communs à la création, à l'entrée et au changement. */
export const memberNameProblems = {
	'member-name-required': 'Choisis ton Nom de Membre dans ce Monde.',
	'member-name-taken': 'Ce Nom de Membre est déjà pris dans ce Monde.'
} as const satisfies Record<MemberNameProblem, string>;
