import { describe, expect, it } from 'vitest';
import { datableKind, eventKindId } from './kinds.ts';

describe('les Types de Fiche qui peuvent avoir une Datation', () => {
	it('Personnage et Événement, quelle que soit la casse', () => {
		expect(datableKind('Personnage')).toBe(true);
		expect(datableKind('Événement')).toBe(true);
		expect(datableKind('personnage')).toBe(true);
		expect(datableKind('ÉVÉNEMENT')).toBe(true);
		expect(datableKind('Événement'.normalize('NFD'))).toBe(true);
	});

	it('ni les autres Types de départ, ni ceux qu’un Monde ajoute', () => {
		for (const name of ['Lieu', 'Faction', 'Objet', 'Dieu', 'Évènement', '']) expect(datableKind(name)).toBe(false);
	});
});

describe('le Type « Événement » d’un Monde, pour ajouter un fait depuis la Frise', () => {
	const kind = (id: string, name: string) => ({ id, name });

	it('se trouve par son nom, casse ignorée', () => {
		expect(eventKindId([kind('a', 'Personnage'), kind('b', 'événement')])).toBe('b');
	});

	it('manque si le Monde n’en a pas', () => {
		expect(eventKindId([kind('a', 'Personnage'), kind('c', 'Évènement')])).toBeUndefined();
	});
});
