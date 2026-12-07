// Ce que le navigateur garde par Monde (brouillons, Fiches vues récemment), sous des clés à préfixe.

/** Retire du stockage toutes les clés qui commencent par `prefix`. */
export function removeKeysStartingWith(storage: Storage, prefix: string) {
	const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(
		(key): key is string => key?.startsWith(prefix) ?? false
	);
	for (const key of keys) storage.removeItem(key);
}
