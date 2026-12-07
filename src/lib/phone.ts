// L'interface téléphone : des mises en page adaptées sur les mêmes routes, pour chercher et
// consulter pendant la séance.

import { pushState } from '$app/navigation';

/**
 * Une fenêtre étroite reçoit la mise en page téléphone. Les feuilles de style répètent
 * ce seuil (`@media (max-width: 40rem)`), qu'une variable CSS ne peut pas porter.
 */
export const phoneMedia = '(max-width: 40rem)';

/**
 * Ouvre la recherche plein écran, sans quitter la page : une entrée d'historique à part,
 * que le retour du téléphone referme. Sans JavaScript, le lien mène à la page de recherche.
 */
export function openPhoneSearch(event: MouseEvent) {
	event.preventDefault();
	pushState('', { phoneSearch: true });
}
