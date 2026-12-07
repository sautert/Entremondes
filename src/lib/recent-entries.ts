// Les Fiches vues récemment : gardées dans le navigateur (stockage local), par Monde et par
// Membre, pour les retrouver sur téléphone. Le navigateur ne garde que leurs identifiants ;
// nom et Type sont relus par la porte (`findEntries`), qui omet ce que le lecteur ne voit plus.

import { removeKeysStartingWith } from './local-storage.ts';

/** Une Fiche vue récemment, telle que la porte la relit : nom et Type actuels. */
export interface RecentEntry {
	id: string;
	name: string;
	kind: { id: string; name: string };
}

/** Combien de Fiches vues récemment le navigateur garde. */
export const recentEntriesKept = 8;

const prefix = 'entremondes:vues-recemment:';

/** La clé des Fiches vues récemment : par Monde, et par Membre (le navigateur peut servir à plusieurs comptes). */
export function recentEntriesKey(worldId: string, memberId: string) {
	return `${prefix}${worldId}:${memberId}`;
}

/** Les identifiants des Fiches vues récemment, la dernière vue d'abord. */
export function readRecentEntries(storage: Storage, key: string): string[] {
	try {
		const ids = JSON.parse(storage.getItem(key) ?? '[]');
		return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [];
	} catch {
		return [];
	}
}

/** Note que la Fiche `entryId` vient d'être vue : elle passe en tête, sans doublon. */
export function rememberRecentEntry(storage: Storage, key: string, entryId: string) {
	const ids = [entryId, ...readRecentEntries(storage, key).filter((id) => id !== entryId)];
	try {
		storage.setItem(key, JSON.stringify(ids.slice(0, recentEntriesKept)));
	} catch {
		// Stockage plein ou refusé : la liste ne se tient plus à jour, sans plus.
	}
}

/** Efface les Fiches vues récemment d'un Monde, quel que soit le Membre (Monde fermé). */
export function clearWorldRecentEntries(storage: Storage, worldId: string) {
	removeKeysStartingWith(storage, `${prefix}${worldId}:`);
}

/** L'adresse qui relit ces Fiches pour le lecteur, dans le Monde `worldId`. */
export function recentEntriesHref(worldId: string, entryIds: string[]) {
	const query = new URLSearchParams(entryIds.map((id) => ['id', id]));
	return `/mondes/${worldId}/vues-recemment?${query}`;
}
