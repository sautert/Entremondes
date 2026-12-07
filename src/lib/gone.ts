/**
 * Le message d'un texte qui a disparu pendant que le Membre l'écrivait (supprimé, ou
 * devenu invisible pour lui) : sans rien dire de qui y a accès (ADR 0004 : invisible et inexistant donnent la même réponse).
 */
export function goneMessage(item: string) {
	return `Tu ne peux plus enregistrer ici : ${item} a été supprimée ou n'est plus visible pour toi. Ce que tu as écrit reste ci-dessous ; copie-le pour le garder.`;
}
