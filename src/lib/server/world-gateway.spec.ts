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
			{ id: 'id' in result ? result.id : undefined, name: 'Les Terres Brisées', isGameMaster: true, color: 'violet' }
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

		expect(opened).toMatchObject({ id, name: 'Les Terres Brisées', isGameMaster: true, color: 'violet' });
		expect(opened?.kinds.map((k) => k.name)).toEqual(['Personnage', 'Lieu', 'Faction', 'Objet', 'Événement']);
	});

	it('un Monde reçoit aussi sa liste de Types de Note de départ, à part de celle des Fiches', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		const opened = gateway.openWorld(accounts.camille, id);

		expect(opened?.noteKinds.map((k) => k.name)).toEqual(['Séance', 'Théorie', 'Réflexion perso', 'Autre']);
		const entryKindIds = new Set(opened?.kinds.map((k) => k.id));
		expect(opened?.noteKinds.some((k) => entryKindIds.has(k.id))).toBe(false);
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

describe("l'Invitation", () => {
	it('le MJ remplace l’Invitation : l’ancien lien cesse de fonctionner, le nouveau fait entrer', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const old = gateway.viewInvite(accounts.camille, id)!;

		const replaced = gateway.replaceInvite(accounts.camille, id);

		expect(replaced).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect(replaced).not.toBe(old);
		expect(gateway.viewInvite(accounts.camille, id)).toBe(replaced);
		expect(gateway.openInvite(accounts.tom, old)).toBeNull();
		expect(gateway.joinByInvite(accounts.tom, old, { memberName: 'Tom' })).toEqual({
			problem: 'invalid-invite'
		});
		expect(gateway.joinByInvite(accounts.tom, replaced!, { memberName: 'Tom' })).toEqual({ worldId: id });
	});

	it('un Membre qui n’est pas MJ ne peut ni voir ni remplacer l’Invitation', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.lea, invite, { memberName: 'Léa' });

		expect(gateway.viewInvite(accounts.lea, id)).toBeNull();
		expect(gateway.replaceInvite(accounts.lea, id)).toBeNull();
		expect(gateway.replaceInvite(accounts.tom, id)).toBeNull();
		expect(gateway.viewInvite(accounts.camille, id)).toBe(invite);
	});

	it('un Membre qui n’est pas MJ ne reçoit l’Invitation dans aucune donnée', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.lea, invite, { memberName: 'Léa' });

		const seenByLea = {
			worlds: gateway.listMyWorlds(accounts.lea),
			opened: gateway.openWorld(accounts.lea, id),
			members: gateway.listMembers(accounts.lea, id),
			invite: gateway.viewInvite(accounts.lea, id),
			rename: gateway.renameMember(accounts.lea, id, { memberName: 'Lili' })
		};

		expect(seenByLea.members).toHaveLength(2);
		expectNoLeak(seenByLea, invite);
	});

	it('une Invitation inconnue est invalide', () => {
		const { gateway, accounts } = createTestBed();

		expect(gateway.openInvite(accounts.tom, 'invitation-inconnue')).toBeNull();
	});

	it('le MJ voit l’Invitation de son Monde ; qui n’en est pas Membre ne la voit pas', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		const invite = gateway.viewInvite(accounts.camille, id);

		expect(invite).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect(gateway.viewInvite(accounts.tom, id)).toBeNull();
	});
});

describe("rejoindre par l'Invitation", () => {
	it('ouvrir l’Invitation montre le Monde à rejoindre ; choisir son Nom de Membre y fait entrer, sans être MJ', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;

		expect(gateway.openInvite(accounts.tom, invite)).toEqual({
			worldId: id,
			worldName: 'Les Terres Brisées',
			alreadyMember: false
		});

		expect(gateway.joinByInvite(accounts.tom, invite, { memberName: ' Tom ' })).toEqual({
			worldId: id
		});
		expect(gateway.listMyWorlds(accounts.tom)).toEqual([
			{ id, name: 'Les Terres Brisées', isGameMaster: false, color: 'violet' }
		]);
		expect(gateway.openInvite(accounts.tom, invite)).toMatchObject({ alreadyMember: true });
	});
	it('un Membre déjà présent qui rouvre l’Invitation arrive sur le Monde, sans doublon ni changement de nom', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.tom, invite, { memberName: 'Tom' });

		expect(gateway.joinByInvite(accounts.tom, invite, { memberName: 'Autre nom' })).toEqual({
			worldId: id
		});
		expect(gateway.joinByInvite(accounts.camille, invite, { memberName: 'Camille' })).toEqual({
			worldId: id
		});

		expect(gateway.listMembers(accounts.tom, id)?.map((m) => m.name)).toEqual(['Camille', 'Tom']);
		expect(gateway.listMyWorlds(accounts.tom)).toHaveLength(1);
	});
});

describe('la liste des Membres', () => {
	it('tout Membre voit chaque Membre avec son Nom de Membre, son nom et son avatar de compte', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'La Conteuse');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.lea, invite, { memberName: 'Lili' });

		const expected = [
			{
				name: 'La Conteuse',
				accountName: 'Camille',
				accountImage: 'https://avatars.test/camille.png',
				isGameMaster: true
			},
			{ name: 'Lili', accountName: 'Léa', accountImage: 'https://avatars.test/lea.png', isGameMaster: false }
		];
		expect(gateway.listMembers(accounts.lea, id)).toMatchObject(expected);
		expect(gateway.listMembers(accounts.camille, id)).toMatchObject(expected);
	});

	it("est introuvable pour qui n'est pas Membre", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Monde-secret-7Q2X', 'Camille-7Q2X');

		const seenByTom = gateway.listMembers(accounts.tom, id);

		expect(seenByTom).toBeNull();
		expectNoLeak(seenByTom, '7Q2X');
	});
});

describe('le Nom de Membre', () => {
	it('à l’entrée, refuse un Nom de Membre vide ou déjà pris dans le Monde, sans tenir compte des majuscules', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.lea, invite, { memberName: 'Léa' });

		expect(gateway.joinByInvite(accounts.tom, invite, { memberName: ' LÉA ' })).toEqual({
			problem: 'member-name-taken'
		});
		expect(gateway.joinByInvite(accounts.tom, invite, { memberName: '  ' })).toEqual({
			problem: 'member-name-required'
		});
		expect(gateway.listMyWorlds(accounts.tom)).toEqual([]);
	});

	it('le même Nom de Membre reste libre dans un autre Monde', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		givenWorld(accounts.camille, 'Aube', 'Camille');
		const brume = givenWorld(accounts.lea, 'Brume', 'Léa');

		const invite = gateway.viewInvite(accounts.lea, brume)!;
		expect(gateway.joinByInvite(accounts.camille, invite, { memberName: 'camille' })).toEqual({
			worldId: brume
		});
	});
	it('un Membre change son Nom de Membre, y compris sa seule casse ; un nom pris ou vide est refusé', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const invite = gateway.viewInvite(accounts.camille, id)!;
		gateway.joinByInvite(accounts.lea, invite, { memberName: 'Léa' });

		expect(gateway.renameMember(accounts.lea, id, { memberName: 'CAMILLE' })).toEqual({
			problem: 'member-name-taken'
		});
		expect(gateway.renameMember(accounts.lea, id, { memberName: '' })).toEqual({
			problem: 'member-name-required'
		});
		expect(gateway.renameMember(accounts.lea, id, { memberName: ' Lili ' })).toEqual({ ok: true });
		expect(gateway.renameMember(accounts.camille, id, { memberName: 'CAMILLE' })).toEqual({ ok: true });

		expect(gateway.listMembers(accounts.tom, id)).toBeNull();
		expect(gateway.listMembers(accounts.lea, id)?.map((m) => m.name)).toEqual(['CAMILLE', 'Lili']);
		expect(gateway.joinByInvite(accounts.tom, invite, { memberName: 'Léa' })).toEqual({ worldId: id });
	});

	it("on ne change pas de Nom de Membre dans un Monde dont on n'est pas Membre", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const id = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		expect(gateway.renameMember(accounts.tom, id, { memberName: 'Tom' })).toEqual({
			problem: 'not-found'
		});
	});
});
