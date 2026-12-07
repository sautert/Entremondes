import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { createTestBed } from './testing/test-bed.ts';

describe('créer un Monde', () => {
	it('la personne qui crée un Monde en devient le MJ et le voit dans ses Mondes', () => {
		const { gateway, accounts } = createTestBed();

		const result = gateway.createWorld(accounts.camille, {
			name: 'Les Terres Brisées',
			memberName: 'Camille'
		});

		expect(gateway.listMyWorlds(accounts.camille)).toEqual([
			{ id: 'id' in result ? result.id : undefined, name: 'Les Terres Brisées', isGameMaster: true }
		]);
	});

	it('refuse un nom de Monde ou un Nom de Membre vide, sans rien créer', () => {
		const { gateway, accounts } = createTestBed();

		expect(gateway.createWorld(accounts.lea, { name: '   ', memberName: 'Léa' })).toEqual({
			problem: 'world-name-required'
		});
		expect(gateway.createWorld(accounts.lea, { name: 'Aube', memberName: ' ' })).toEqual({
			problem: 'member-name-required'
		});
		expect(gateway.listMyWorlds(accounts.lea)).toEqual([]);
	});

	it('retire les espaces autour des noms', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		givenWorld(accounts.lea, '  Aube  ', ' Léa ');

		expect(gateway.listMyWorlds(accounts.lea).map((w) => w.name)).toEqual(['Aube']);
	});

	it('donne à chaque Monde un identifiant aléatoire', () => {
		const { accounts, givenWorld } = createTestBed();
		const ids = ['A', 'B', 'C'].map((name) => givenWorld(accounts.lea, name));

		expect(new Set(ids).size).toBe(3);
		for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);
	});
});

describe('ouvrir un Monde', () => {
	it('un Monde reçoit à sa création la liste de Types de départ', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		const opened = gateway.openWorld(accounts.camille, id);

		expect(opened).toMatchObject({ id, name: 'Les Terres Brisées', isGameMaster: true });
		expect(opened?.kinds.map((k) => k.name)).toEqual([
			'Personnage',
			'Lieu',
			'Faction',
			'Objet',
			'Événement'
		]);
	});

	it("un Monde dont on n'est pas Membre est introuvable, comme un Monde qui n'existe pas", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		expect(gateway.openWorld(accounts.tom, id)).toBeNull();
		expect(gateway.openWorld(accounts.tom, 'monde-qui-n-existe-pas')).toBeNull();
	});
});

describe('mes Mondes', () => {
	it("liste tous les Mondes de la personne, pour passer de l'un à l'autre", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const aube = givenWorld(accounts.lea, 'Aube', 'Léa');
		const brume = givenWorld(accounts.lea, 'Brume', 'Léa');

		expect(gateway.listMyWorlds(accounts.lea).map((w) => w.id)).toEqual([aube, brume]);
		expect(gateway.openWorld(accounts.lea, brume)?.name).toBe('Brume');
	});

	it('ne laisse aucune trace des Mondes des autres', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const secret = givenWorld(accounts.camille, 'Monde-secret-7Q2X', 'Camille-7Q2X');
		givenWorld(accounts.tom, 'Chez Tom', 'Tom');

		const seenByTom = {
			worlds: gateway.listMyWorlds(accounts.tom),
			opened: gateway.openWorld(accounts.tom, secret)
		};

		expect(seenByTom.worlds).toHaveLength(1);
		expectNoLeak(seenByTom, '7Q2X');
		expectNoLeak(seenByTom, secret);
	});
});
