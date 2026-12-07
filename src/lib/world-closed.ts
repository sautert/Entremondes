/**
 * Un Monde fermé au compte : il n'en est pas (ou plus) Membre, ou le Monde n'existe pas ;
 * les deux donnent la même 404. Le navigateur y efface les brouillons locaux de ce Monde
 * (ticket 17 : un Membre retiré n'en garde rien).
 */
export const worldClosed = {
	/** La dépendance du chargement du Monde, pour le revérifier (`invalidate`). */
	dependency: 'entremondes:monde',
	error: { message: 'Introuvable', worldClosed: true }
} as const;
