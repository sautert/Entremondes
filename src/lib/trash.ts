// La suppression et la Corbeille, ce que le navigateur en partage avec la porte.

/** Combien de temps (en ms) le Membre qui a supprimé un élément peut encore l'annuler. */
export const undoDelay = 15_000;

/** Combien de temps (en ms) le message « Supprimé · Annuler » reste affiché : moins que `undoDelay`. */
export const undoNoticeDuration = 8_000;

/** La sorte d'un élément supprimé : une Fiche, une Note ou une Relation. */
export type TrashSort = 'entry' | 'note' | 'relation';

/** Les sortes, dans l'ordre où la Corbeille les propose. */
export const trashSorts: readonly TrashSort[] = ['entry', 'note', 'relation'];

/** La valeur reçue (d'un formulaire, d'une adresse) est une sorte. */
export function isTrashSort(value: unknown): value is TrashSort {
	return trashSorts.includes(value as TrashSort);
}

/** Un élément supprimé, désigné par sa sorte et son identifiant. */
export interface TrashRef {
	sort: TrashSort;
	id: string;
}

/** Le paramètre d'adresse qui porte le message « Supprimé · Annuler » : `?supprime=entry:<id>`. */
export const deletedParam = 'supprime';

/** Le paramètre d'adresse qui dit qu'une annulation est arrivée trop tard. */
export const undoRefusedParam = 'annulation';

/** La valeur de `deletedParam` pour un élément supprimé. */
export function deletedValue({ sort, id }: TrashRef) {
	return `${sort}:${id}`;
}

/** L'élément supprimé que porte `deletedParam` ; `null` s'il n'y en a pas ou s'il est mal formé. */
export function readDeleted(value: string | null): TrashRef | null {
	const at = value?.indexOf(':') ?? -1;
	if (!value || at < 0) return null;
	const sort = value.slice(0, at);
	const id = value.slice(at + 1);
	return isTrashSort(sort) && id ? { sort, id } : null;
}

/** L'adresse `href`, avec le message « Supprimé · Annuler » pour cet élément. */
export function withDeletedNotice(href: string, ref: TrashRef) {
	const [path, query = ''] = href.split('?');
	const params = new URLSearchParams(query);
	params.set(deletedParam, deletedValue(ref));
	return `${path}?${params}`;
}

/** Les sortes d'éléments au pluriel, comme dans l'adresse de la Corbeille (`?sorte=fiches`). */
export const sortSlugs: Record<TrashSort, string> = { entry: 'fiches', note: 'notes', relation: 'relations' };
