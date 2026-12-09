import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { entry } from './db/schema.ts';
import type { Dating, DatingBound } from '../dating.ts';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { Visibility } from '../visibility.ts';
import type { Account, EntryInput } from './world-gateway.ts';

// La Frise (spec Frise, ADR 0006) : les Fiches datées que le Membre voit, triées par rang.

const emptyText = { type: 'doc', content: [{ type: 'paragraph' }] };

function bound(year: number, month: number | null = null, day: number | null = null, approximate = false): DatingBound {
	return { year, month, day, approximate };
}
const instant = (start: DatingBound): Dating => ({ form: 'instant', start });

/** Un Monde dont Camille est la MJ, avec Léa, et de quoi y créer des Fiches. */
function givenWorld() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	givenMember(worldId, accounts.lea, 'Léa');
	const evenement = gateway.openWorld(accounts.camille, worldId)!.kinds.find((k) => k.name === 'Événement')!;

	/** Crée une Fiche qui doit être acceptée et rend son identifiant. */
	function givenEntry(name: string, input: Partial<EntryInput> = {}, account: Account = accounts.camille) {
		const created = gateway.createEntry(account, worldId, {
			name,
			kindId: evenement.id,
			aliases: [],
			text: emptyText,
			...input
		});
		if ('problem' in created) throw new Error(created.problem);
		return created.entryId;
	}

	/** Change la Datation d'une Fiche, comme le formulaire « Modifier ». */
	function redate(entryId: string, dating: Dating | null, account: Account = accounts.camille) {
		const opened = gateway.openEntry(account, worldId, entryId)!;
		const saved = gateway.saveEntry(
			account,
			worldId,
			entryId,
			asOpened(
				{ name: opened.name, kindId: opened.kind.id, aliases: opened.aliases, text: opened.text, dating },
				opened
			)
		);
		if (!('revisionId' in saved)) throw new Error(JSON.stringify(saved));
	}

	const names = (account: Account) => gateway.timeline(account, worldId)?.map((f) => f.name);

	return { ...bed, worldId, evenement, givenEntry, redate, names };
}

describe('la Frise', () => {
	it('liste les Fiches datées, de la plus ancienne à la plus récente, chacune une fois à son début', () => {
		const { gateway, accounts, worldId, evenement, givenEntry } = givenWorld();
		const guerre: Dating = { form: 'period', start: bound(312), end: bound(340) };
		givenEntry('Le siège', { dating: instant(bound(312, 5, 3)) });
		givenEntry('La guerre des Cendres', { dating: guerre });
		givenEntry('Bren');
		givenEntry('La Chute de Valmor', { dating: instant(bound(250, null, null, true)) });
		givenEntry('Le printemps', { dating: instant(bound(312, 5)) });
		givenEntry('La fondation', { dating: instant(bound(-120)) });
		givenEntry("L'Empire", { dating: { form: 'ongoing', start: bound(400) } });

		const facts = gateway.timeline(accounts.lea, worldId)!;

		expect(facts.map((f) => f.name)).toEqual([
			'La fondation',
			'La Chute de Valmor',
			'La guerre des Cendres',
			'Le printemps',
			'Le siège',
			"L'Empire"
		]);
		expect(facts[2]).toEqual({
			id: expect.any(String),
			name: 'La guerre des Cendres',
			kind: { id: evenement.id, name: 'Événement' },
			dating: guerre
		});
	});

	it("range les faits de même rang dans l'ordre où ils ont reçu ce rang, quel que soit le « vers »", () => {
		const { accounts, givenEntry, redate, names } = givenWorld();
		const premier = givenEntry('Premier', { dating: instant(bound(312, 5)) });
		givenEntry('Deuxième', { dating: instant(bound(312, 5, null, true)) });
		const venuDAilleurs = givenEntry('Venu d’ailleurs', { dating: instant(bound(100)) });

		redate(venuDAilleurs, instant(bound(312, 5)));
		expect(names(accounts.lea)).toEqual(['Premier', 'Deuxième', 'Venu d’ailleurs']);

		// Changer la Datation sans changer de rang garde la place ; en changer, puis revenir, non.
		redate(premier, { form: 'period', start: bound(312, 5, null, true), end: bound(320) });
		expect(names(accounts.lea)).toEqual(['Premier', 'Deuxième', 'Venu d’ailleurs']);
		redate(premier, instant(bound(313)));
		redate(premier, instant(bound(312, 5)));
		expect(names(accounts.lea)).toEqual(['Deuxième', 'Venu d’ailleurs', 'Premier']);
	});

	it('quitte la Frise avec la Corbeille ou sans Datation ; restaurée, elle revient après ceux de son rang', () => {
		const { gateway, accounts, worldId, givenEntry, redate, names } = givenWorld();
		const jetee = givenEntry('Jetée', { dating: instant(bound(312)) });
		givenEntry('Restée', { dating: instant(bound(312)) });
		const effacee = givenEntry('Effacée', { dating: instant(bound(313)) });

		gateway.deleteEntry(accounts.camille, worldId, jetee);
		redate(effacee, null);
		expect(names(accounts.lea)).toEqual(['Restée']);

		expect(gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: jetee })).toEqual({ ok: true });
		expect(names(accounts.lea)).toEqual(['Restée', 'Jetée']);
	});

	it("ne garde aucune trace d'une Fiche que le Membre ne voit pas", () => {
		const { gateway, accounts, worldId, givenEntry, names } = givenWorld();
		const reservee: Visibility = { level: 'author_and_gm', memberIds: [] };
		givenEntry('La Prophétie des 98765', { dating: instant(bound(98765)), visibility: reservee });
		givenEntry('Le secret', { dating: instant(bound(312)), visibility: reservee });
		givenEntry('Le siège', { dating: instant(bound(312)) });

		expect(names(accounts.camille)).toEqual(['Le secret', 'Le siège', 'La Prophétie des 98765']);
		const seenByLea = gateway.timeline(accounts.lea, worldId);
		expect(seenByLea?.map((f) => f.name)).toEqual(['Le siège']);
		expectNoLeak(seenByLea, '98765');
		expectNoLeak(seenByLea, 'Le secret');
	});

	it("n'existe pas pour qui n'est pas Membre du Monde", () => {
		const { gateway, accounts, worldId } = givenWorld();

		expect(gateway.timeline(accounts.sam, worldId)).toBeNull();
	});
});

describe("l'ordre manuel au même rang", () => {
	it('monte ou descend un fait parmi ceux de son rang, sans créer de Version', () => {
		const { gateway, accounts, worldId, givenEntry, names } = givenWorld();
		givenEntry('Premier', { dating: instant(bound(312)) });
		const deuxieme = givenEntry('Deuxième', { dating: instant(bound(312, null, null, true)) });
		const troisieme = givenEntry('Troisième', { dating: instant(bound(312)) });
		const before = gateway.openEntry(accounts.lea, worldId, deuxieme)!.revisionId;

		expect(gateway.moveOnTimeline(accounts.lea, worldId, deuxieme, 'up')).toEqual({ ok: true });
		expect(names(accounts.lea)).toEqual(['Deuxième', 'Premier', 'Troisième']);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, troisieme, 'up')).toEqual({ ok: true });
		expect(gateway.moveOnTimeline(accounts.camille, worldId, deuxieme, 'down')).toEqual({ ok: true });
		expect(names(accounts.lea)).toEqual(['Troisième', 'Deuxième', 'Premier']);

		expect(gateway.openEntry(accounts.lea, worldId, deuxieme)!.revisionId).toBe(before);
		expect(gateway.listEntryHistory(accounts.lea, worldId, deuxieme)).toHaveLength(1);
	});

	it('laisse à leur place les faits que le Membre ne voit pas, sans rien en trahir', () => {
		const { gateway, accounts, worldId, givenEntry, names } = givenWorld();
		const reservee: Visibility = { level: 'author_and_gm', memberIds: [] };
		const premier = givenEntry('Premier', { dating: instant(bound(312)) });
		const secret = givenEntry('Le secret', { dating: instant(bound(312)), visibility: reservee });
		const troisieme = givenEntry('Troisième', { dating: instant(bound(312)) });
		givenEntry('Plus tard', { dating: instant(bound(400)) });

		const moved = gateway.moveOnTimeline(accounts.lea, worldId, troisieme, 'up');
		expect(moved).toEqual({ ok: true });
		expectNoLeak(moved, 'secret');
		expect(names(accounts.lea)).toEqual(['Troisième', 'Premier', 'Plus tard']);
		expect(names(accounts.camille)).toEqual(['Troisième', 'Le secret', 'Premier', 'Plus tard']);

		// Pas de voisin visible de même rang, un fait invisible ou inconnu : le même refus.
		const refused = { problem: 'refused' };
		expect(gateway.moveOnTimeline(accounts.lea, worldId, troisieme, 'up')).toEqual(refused);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, premier, 'down')).toEqual(refused);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, secret, 'up')).toEqual(refused);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, 'inconnue', 'up')).toEqual(refused);
		expect(gateway.moveOnTimeline(accounts.sam, worldId, premier, 'up')).toBeNull();
		expect(names(accounts.camille)).toEqual(['Troisième', 'Le secret', 'Premier', 'Plus tard']);
	});

	it('range après ceux de son rang un fait qui le reçoit, même après un ordre manuel', () => {
		const { gateway, accounts, worldId, givenEntry, redate, names } = givenWorld();
		givenEntry('Premier', { dating: instant(bound(312)) });
		const deuxieme = givenEntry('Deuxième', { dating: instant(bound(312)) });
		const venu = givenEntry('Venu d’ailleurs', { dating: instant(bound(100)) });
		const jete = givenEntry('Jeté', { dating: instant(bound(312)) });
		gateway.moveOnTimeline(accounts.lea, worldId, jete, 'up');
		gateway.moveOnTimeline(accounts.lea, worldId, jete, 'up');
		gateway.deleteEntry(accounts.camille, worldId, jete);
		gateway.moveOnTimeline(accounts.lea, worldId, deuxieme, 'up');

		redate(venu, instant(bound(312)));
		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: jete });

		expect(names(accounts.lea)).toEqual(['Deuxième', 'Premier', 'Venu d’ailleurs', 'Jeté']);
	});

	it('range en dernier à son rang un fait daté sans place, et sait le déplacer', () => {
		const { db, gateway, accounts, worldId, givenEntry, names } = givenWorld();
		const sansPlace = givenEntry('Sans place', { dating: instant(bound(312)) });
		givenEntry('Premier', { dating: instant(bound(312)) });
		givenEntry('Deuxième', { dating: instant(bound(312)) });
		givenEntry('Plus tard', { dating: instant(bound(400)) });
		// Un état que la porte ne produit pas : une Fiche datée restée sans place.
		db.update(entry).set({ timelinePlace: null }).where(eq(entry.id, sansPlace)).run();

		expect(names(accounts.lea)).toEqual(['Premier', 'Deuxième', 'Sans place', 'Plus tard']);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, sansPlace, 'up')).toEqual({ ok: true });
		expect(names(accounts.lea)).toEqual(['Premier', 'Sans place', 'Deuxième', 'Plus tard']);
		expect(gateway.moveOnTimeline(accounts.lea, worldId, sansPlace, 'up')).toEqual({ ok: true });
		expect(names(accounts.lea)).toEqual(['Sans place', 'Premier', 'Deuxième', 'Plus tard']);
	});
});
