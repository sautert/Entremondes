import type { DatingProblem } from './dating.ts';

/** Les messages des refus d'une Datation, que l'aperçu du formulaire montre aussi. */
export const datingProblems = {
	'invalid-dating': "La Datation n'a pas pu être lue ; réessaie.",
	'dating-year-invalid': "Donne l'année de la Datation : un nombre entier, négatif ou nul s'il le faut.",
	'dating-month-invalid': 'Choisis un mois de janvier à décembre.',
	'dating-day-without-month': 'Un jour ne va pas sans son mois : choisis le mois, ou retire le jour.',
	'dating-day-invalid': "Ce jour n'existe pas dans ce mois.",
	'dating-end-before-start': 'La fin de la période vient avant son début.'
} as const satisfies Record<DatingProblem, string>;
