import { describe, expect, it } from 'vitest';
import type { Dating } from '../dating.ts';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { Visibility } from '../visibility.ts';
import type { Account, EntryInput } from './world-gateway.ts';

// La Datation d'une Fiche (spec Frise, ADR 0006) : elle fait partie de sa Version.

const emptyText = { type: 'doc', content: [{ type: 'paragraph' }] };

const chute: Dating = { form: 'instant', start: { year: 250, month: null, day: null, approximate: true } };
const guerre: Dating = {
	form: 'period',
	start: { year: 312, month: 5, day: 3, approximate: false },
	end: { year: 340, month: null, day: null, approximate: false }
};

/** Un Monde dont Camille est la MJ, avec Léa, et de quoi y créer une Fiche. */
function givenWorldWithEntries() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const lea = givenMember(worldId, accounts.lea, 'Léa');
	const evenement = gateway.openWorld(accounts.camille, worldId)!.kinds.find((k) => k.name === 'Événement')!;

	/** Crée une Fiche qui doit être acceptée ; rend son identifiant et sa première Version. */
	function givenEntry(account: Account, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, {
			name: 'La Chute de Valmor',
			kindId: evenement.id,
			aliases: [],
			text: emptyText,
			...input
		});
		if ('problem' in created) throw new Error(created.problem);
		return created;
	}

	/** Ce que le Membre renvoie de la Fiche telle qu'il l'a ouverte, avec `changes` par-dessus. */
	function editedFrom(account: Account, entryId: string, changes: Partial<EntryInput> = {}) {
		const opened = gateway.openEntry(account, worldId, entryId)!;
		return asOpened(
			{
				name: opened.name,
				kindId: opened.kind.id,
				aliases: opened.aliases,
				text: opened.text,
				dating: opened.dating,
				...changes
			},
			opened
		);
	}

	return { ...bed, worldId, lea, givenEntry, editedFrom };
}

describe("la Datation d'une Fiche", () => {
	it('se donne à la création et se lit en ouvrant la Fiche ; une Fiche peut ne pas en avoir', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithEntries();

		const datee = givenEntry(accounts.camille, { dating: chute });
		const sansDate = givenEntry(accounts.camille, { name: 'Bren' });

		expect(gateway.openEntry(accounts.lea, worldId, datee.entryId)?.dating).toEqual(chute);
		expect(gateway.openEntry(accounts.lea, worldId, sansDate.entryId)?.dating).toBeNull();
	});
});

describe('seules les Fiches « Personnage » et « Événement » ont une Datation', () => {
	it('une Fiche d’un autre Type, créée avec une Datation, n’en garde aucune', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithEntries();
		const kinds = gateway.openWorld(accounts.camille, worldId)!.kinds;
		const lieu = kinds.find((k) => k.name === 'Lieu')!;
		const personnage = kinds.find((k) => k.name === 'Personnage')!;

		const valmor = givenEntry(accounts.camille, { name: 'Valmor', kindId: lieu.id, dating: chute });
		const bren = givenEntry(accounts.camille, { name: 'Bren', kindId: personnage.id, dating: chute });

		expect(gateway.openEntry(accounts.lea, worldId, valmor.entryId)?.dating).toBeNull();
		expect(gateway.openEntry(accounts.lea, worldId, bren.entryId)?.dating).toEqual(chute);
	});

	it('une Fiche datée qui passe à un autre Type perd sa Datation, que son historique garde', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const lieu = gateway.openWorld(accounts.camille, worldId)!.kinds.find((k) => k.name === 'Lieu')!;
		const first = givenEntry(accounts.camille, { dating: chute });

		gateway.saveEntry(
			accounts.lea,
			worldId,
			first.entryId,
			editedFrom(accounts.lea, first.entryId, { kindId: lieu.id })
		);

		expect(gateway.openEntry(accounts.lea, worldId, first.entryId)?.dating).toBeNull();
		expect(gateway.listEntryHistory(accounts.lea, worldId, first.entryId)?.map((v) => v.changed)).toEqual([
			['kind', 'dating'],
			null
		]);
		expect(gateway.openEntryRevision(accounts.lea, worldId, first.entryId, first.revisionId)?.dating).toEqual(chute);
	});

	it('un Type qu’un Monde ajoute n’a pas de Datation, même sans Datation envoyée (« Corriger »)', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const added = gateway.addKind(accounts.camille, worldId, { name: 'Bataille' });
		if (!('kindId' in added)) throw new Error('Type attendu');
		const { entryId } = givenEntry(accounts.camille, { dating: chute });
		const { dating: _, ...withoutDating } = editedFrom(accounts.lea, entryId, { kindId: added.kindId });

		gateway.saveEntry(accounts.lea, worldId, entryId, withoutDating);

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toMatchObject({
			kind: { name: 'Bataille' },
			dating: null
		});
	});
});

describe('ce que la porte refuse dans une Datation', () => {
	it('à la création comme à l’enregistrement, et rien ne change', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const avril: Dating = { form: 'instant', start: { year: 312, month: 4, day: 31, approximate: false } };
		const aRebours: Dating = { ...guerre, start: guerre.end, end: guerre.start };

		const created = gateway.createEntry(accounts.lea, worldId, {
			name: 'Le siège',
			kindId: gateway.openWorld(accounts.lea, worldId)!.kinds[0].id,
			aliases: [],
			text: emptyText,
			dating: avril
		});
		const { entryId, revisionId } = givenEntry(accounts.camille, { dating: chute });
		const saved = gateway.saveEntry(
			accounts.lea,
			worldId,
			entryId,
			editedFrom(accounts.lea, entryId, { dating: aRebours })
		);

		expect(created).toEqual({ problem: 'dating-day-invalid' });
		expect(saved).toEqual({ problem: 'dating-end-before-start' });
		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toMatchObject({ revisionId, dating: chute });
	});
});

describe('changer la Datation', () => {
	it('crée une nouvelle Version, et l’historique montre « Datation » parmi les éléments changés', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const { entryId } = givenEntry(accounts.camille);

		const dated = gateway.saveEntry(
			accounts.lea,
			worldId,
			entryId,
			editedFrom(accounts.lea, entryId, { dating: guerre })
		);
		const undated = gateway.saveEntry(
			accounts.lea,
			worldId,
			entryId,
			editedFrom(accounts.lea, entryId, { dating: null })
		);

		expect(dated).toHaveProperty('revisionId');
		expect(undated).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.lea, worldId, entryId)?.dating).toBeNull();
		expect(gateway.listEntryHistory(accounts.lea, worldId, entryId)?.map((v) => v.changed)).toEqual([
			['dating'],
			['dating'],
			null
		]);
	});

	it('un enregistrement qui n’envoie pas de Datation (« Corriger » sur téléphone) la garde telle quelle', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const { entryId } = givenEntry(accounts.camille, { dating: guerre });
		const { dating: _, ...withoutDating } = editedFrom(accounts.lea, entryId, { name: 'La guerre des Cendres' });

		gateway.saveEntry(accounts.lea, worldId, entryId, withoutDating);

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toMatchObject({
			name: 'La guerre des Cendres',
			dating: guerre
		});
	});
});

describe('la Datation et le Conflit', () => {
	it('deux Membres qui changent la Datation : Conflit, avec la Datation de l’autre', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const { entryId } = givenEntry(accounts.camille, { dating: chute });
		const leaOpened = editedFrom(accounts.lea, entryId, { dating: guerre });
		gateway.saveEntry(accounts.camille, worldId, entryId, editedFrom(accounts.camille, entryId, { dating: null }));

		const result = gateway.saveEntry(accounts.lea, worldId, entryId, leaOpened);

		if (!('conflict' in result)) throw new Error('Conflit attendu');
		expect(result.conflict.elements).toEqual(['dating']);
		expect(result.conflict.theirs.dating).toBeNull();
	});

	it('l’un change la Datation, l’autre le nom : les deux changements restent', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const { entryId } = givenEntry(accounts.camille, { dating: chute });
		const leaOpened = editedFrom(accounts.lea, entryId, { dating: guerre });
		gateway.saveEntry(accounts.camille, worldId, entryId, editedFrom(accounts.camille, entryId, { name: 'La Chute' }));

		gateway.saveEntry(accounts.lea, worldId, entryId, leaOpened);

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toMatchObject({ name: 'La Chute', dating: guerre });
	});
});

describe('la Datation dans l’historique', () => {
	it('une Version ouverte montre sa Datation, et la restaurer la ramène', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const first = givenEntry(accounts.camille, { dating: chute });
		gateway.saveEntry(
			accounts.lea,
			worldId,
			first.entryId,
			editedFrom(accounts.lea, first.entryId, { dating: guerre })
		);
		const current = gateway.openEntry(accounts.lea, worldId, first.entryId)!;

		expect(gateway.openEntryRevision(accounts.lea, worldId, first.entryId, first.revisionId)?.dating).toEqual(chute);
		const restored = gateway.restoreEntryRevision(accounts.lea, worldId, first.entryId, {
			revisionId: first.revisionId,
			baseRevisionId: current.revisionId
		});

		expect(restored).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.lea, worldId, first.entryId)?.dating).toEqual(chute);
	});
});

describe('la Datation partage la Visibilité de la Fiche', () => {
	/** Une Datation dont l'année sert de marqueur : elle ne doit figurer nulle part. */
	const secrete: Dating = { form: 'instant', start: { year: 98765, month: null, day: null, approximate: false } };
	const reservee: Visibility = { level: 'author_and_gm', memberIds: [] };

	it("la Datation d'une Fiche que je ne vois pas n'apparaît nulle part", () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithEntries();
		const { entryId, revisionId } = givenEntry(accounts.camille, { dating: secrete, visibility: reservee });

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toBeNull();
		expectNoLeak(gateway.listEntries(accounts.lea, worldId), '98765');
		expectNoLeak(gateway.listEntryHistory(accounts.lea, worldId, entryId), '98765');
		expectNoLeak(gateway.openEntryRevision(accounts.lea, worldId, entryId, revisionId), '98765');
	});

	it("la Datation d'une Version que je ne voyais pas à l'époque n'apparaît ni dans l'historique ni dans un Conflit", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithEntries();
		const { entryId } = givenEntry(accounts.camille, { dating: secrete, visibility: reservee });
		gateway.saveEntry(
			accounts.camille,
			worldId,
			entryId,
			editedFrom(accounts.camille, entryId, { dating: chute, visibility: { level: 'world', memberIds: [] } })
		);
		const leaOpened = editedFrom(accounts.lea, entryId, { dating: guerre });
		gateway.saveEntry(accounts.camille, worldId, entryId, editedFrom(accounts.camille, entryId, { dating: null }));

		const history = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;
		const conflict = gateway.saveEntry(accounts.lea, worldId, entryId, leaOpened);

		expect(history.map((v) => v.changed)).toEqual([['dating'], null]);
		for (const { revisionId } of history) {
			expectNoLeak(gateway.openEntryRevision(accounts.lea, worldId, entryId, revisionId), '98765');
		}
		expect(conflict).toHaveProperty('conflict');
		expectNoLeak(conflict, '98765');
	});
});
