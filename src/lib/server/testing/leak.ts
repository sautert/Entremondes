import { stringify } from 'devalue';
import { expect } from 'vitest';

/**
 * Test de fuite : sérialise **toute** la donnée rendue, comme SvelteKit l'envoie au
 * navigateur (devalue), et vérifie que le marqueur d'un secret n'y figure nulle part,
 * pas seulement dans ce qui serait affiché.
 */
export function expectNoLeak(data: unknown, marker: string) {
	const serialized = stringify(data);
	expect(serialized, `le marqueur « ${marker} » a fuité`).not.toContain(marker);
}
