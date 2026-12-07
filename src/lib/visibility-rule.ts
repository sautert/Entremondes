import type { Visibility } from './visibility.ts';

// La règle de Visibilité (spec, module 3) : pure, sans base. La porte l'applique ; le
// navigateur s'en sert seulement pour avertir avant qu'un Membre ne s'exclue.

/** Le lecteur, tel que la règle le voit. */
export interface Reader {
	memberId: string;
	isGameMaster: boolean;
	/** Retiré du Monde (ticket 17) : il ne voit plus rien. */
	removed: boolean;
}

/** Ce qui porte une Visibilité : une Fiche, une Note, une Relation ou un passage. */
export interface Visible {
	authorId: string;
	visibility: Visibility;
}

/**
 * Le lecteur voit-il cet élément ? Un Membre retiré ne voit rien ; le MJ voit tout ;
 * l'Auteur est toujours inclus ; un Membre choisi voit ce qui le cite.
 */
export function canSee(reader: Reader, { authorId, visibility }: Visible): boolean {
	if (reader.removed) return false;
	if (reader.isGameMaster) return true;
	if (reader.memberId === authorId) return true;
	switch (visibility.level) {
		case 'world':
			return true;
		case 'chosen_members':
			return visibility.memberIds.includes(reader.memberId);
		case 'author_and_gm':
			return false;
	}
}
