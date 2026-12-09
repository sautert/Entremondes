import type { RevisionNature } from './server/world-gateway.ts';

// Ce que l'historique affiche d'une Version : sa nature, ses éléments changés, et les
// refus d'une restauration. Partagé par les pages de Fiche, de Note et de Relation.

/** Le nom d'un élément d'une Fiche, d'une Note ou d'une Relation, en minuscules dans une phrase. */
const elementNames: Record<string, string> = {
	name: 'nom',
	kind: 'Type',
	dating: 'Datation',
	aliases: 'Alias',
	illustration: 'Illustration',
	visibility: 'Visibilité',
	text: 'texte',
	title: 'titre',
	label: 'libellé',
	inverseLabel: 'libellé inverse'
};

/** Les éléments changés, tels qu'on les lit : « nom, Type, texte » ; `null` pour la plus ancienne Version. */
export function changedLabel(changed: string[] | null): string | null {
	return changed && changed.map((element) => elementNames[element] ?? element).join(', ');
}

/** Ce qui a créé la Version, quand ce n'est pas un simple enregistrement. */
export function natureLabel(nature: RevisionNature): string | null {
	switch (nature) {
		case 'save':
			return null;
		case 'restore':
			return 'restauration';
		case 'narrowing':
			return 'passages resserrés';
		case 'deletion':
			return 'suppression';
		case 'recovery':
			return 'retour de la Corbeille';
	}
}

/** Les refus d'une restauration, pour `item` (« la Fiche », « la Note », « la Relation »). */
export function restoreProblemMessage(problem: string, item: string): string {
	switch (problem) {
		case 'self-exclusion-unconfirmed':
			return `Avec la Visibilité de cette Version, tu ne verras plus ${item} : coche la case pour confirmer.`;
		case 'gone':
			return `Tu ne peux plus restaurer ici : ${item} a été supprimée ou n'est plus visible pour toi.`;
		default:
			return 'Cette Version ne peut pas être restaurée.';
	}
}
