import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { Account, EntryInput } from './world-gateway.ts';

const emptyDoc = { type: 'doc', content: [{ type: 'paragraph' }] };

/** Un Monde dont Camille est le MJ, avec Léa, Tom et Sam, et de quoi y créer des Fiches. */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;

	/** Crée une Fiche qui doit être acceptée, et rend son identifiant. */
	function givenEntry(account: Account, name: string, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, { name, kindId, aliases: [], text: emptyDoc, ...input });
		if ('problem' in created) throw new Error(created.problem);
		return created.entryId;
	}

	return { ...bed, worldId, members, givenEntry };
}

describe('relier deux Fiches', () => {
	it('la Relation se lit dans les deux sens, chacune avec le libellé qui convient', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.tom, 'Bren');

		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: '  sœur de ',
			inverseLabel: ' frère de  '
		});
		if ('problem' in created) throw new Error(created.problem);

		expect(gateway.openEntry(accounts.tom, worldId, alia)?.relations).toMatchObject([
			{ id: created.relationId, label: 'sœur de', reversed: false, other: { id: bren, name: 'Bren' } }
		]);
		expect(gateway.openEntry(accounts.tom, worldId, bren)?.relations).toMatchObject([
			{ id: created.relationId, label: 'frère de', reversed: false, other: { id: alia, name: 'Alia' } }
		]);
	});
});

describe('une Relation sans libellé inverse', () => {
	it("vue depuis son arrivée, elle garde son libellé et se lit de l'autre Fiche vers celle-ci", () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const forge = givenEntry(accounts.lea, 'La Forge');

		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: bren,
			toEntryId: forge,
			label: 'travaille à',
			inverseLabel: '   '
		});
		if ('problem' in created) throw new Error(created.problem);

		expect(gateway.openEntry(accounts.lea, worldId, bren)?.relations).toMatchObject([
			{ label: 'travaille à', reversed: false, other: { name: 'La Forge' } }
		]);
		expect(gateway.openEntry(accounts.lea, worldId, forge)?.relations).toMatchObject([
			{ label: 'travaille à', reversed: true, other: { name: 'Bren' } }
		]);
	});
});

describe('ce que la porte refuse pour une Relation', () => {
	it('refuse un libellé vide et une Relation d’une Fiche vers elle-même, sans rien créer', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');

		expect(gateway.createRelation(accounts.lea, worldId, { fromEntryId: alia, toEntryId: bren, label: ' ' })).toEqual({
			problem: 'relation-label-required'
		});
		expect(gateway.createRelation(accounts.lea, worldId, { fromEntryId: alia, toEntryId: alia, label: 'x' })).toEqual({
			problem: 'relation-same-entry'
		});
		expect(gateway.openEntry(accounts.lea, worldId, alia)?.relations).toEqual([]);
	});

	it("refuse comme introuvable de relier une Fiche invisible, inexistante ou d'un autre Monde", () => {
		const { gateway, accounts, worldId, givenEntry, givenWorld } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const secret = givenEntry(accounts.lea, 'Secret', { visibility: { level: 'author_and_gm', memberIds: [] } });
		const otherWorldId = givenWorld(accounts.tom, 'Ailleurs', 'Tom');
		const elsewhere = gateway.createEntry(accounts.tom, otherWorldId, {
			name: 'Ailleurs',
			kindId: gateway.openWorld(accounts.tom, otherWorldId)!.kinds[0].id,
			aliases: [],
			text: emptyDoc
		});
		if ('problem' in elsewhere) throw new Error(elsewhere.problem);

		for (const toEntryId of [secret, 'fiche-qui-n-existe-pas', elsewhere.entryId]) {
			expect(gateway.createRelation(accounts.tom, worldId, { fromEntryId: alia, toEntryId, label: 'x' })).toEqual({
				problem: 'not-found'
			});
			expect(
				gateway.createRelation(accounts.tom, worldId, { fromEntryId: toEntryId, toEntryId: alia, label: 'x' })
			).toEqual({
				problem: 'not-found'
			});
		}
		expect(gateway.openEntry(accounts.camille, worldId, alia)?.relations).toEqual([]);
	});
});

/**
 * Tests de fuite (spec, Testing Decisions) : une Relation n'apparaît que si elle et ses
 * deux extrémités sont visibles ; sinon, rien d'elle ne parvient au lecteur, ni son
 * libellé, ni son identifiant, ni le nom de l'extrémité invisible.
 */
describe('les Relations, sans fuite', () => {
	it("une Relation invisible : rien pour l'exclu ; le Membre choisi, l'Auteur et le MJ la voient", () => {
		const { gateway, accounts, worldId, members, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.tom, 'Alia');
		const bren = givenEntry(accounts.tom, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'complice-R7K2',
			inverseLabel: 'receleur-R7K2',
			visibility: { level: 'chosen_members', memberIds: [members.sam] }
		});
		if ('problem' in created) throw new Error(created.problem);

		for (const entryId of [alia, bren]) {
			const opened = gateway.openEntry(accounts.tom, worldId, entryId);
			expect(opened?.relations).toEqual([]);
			expectNoLeak(opened, 'R7K2');
			expectNoLeak(opened, created.relationId);
		}
		expect(gateway.openRelation(accounts.tom, worldId, created.relationId)).toBeNull();

		for (const account of [accounts.sam, accounts.lea, accounts.camille]) {
			expect(gateway.openEntry(account, worldId, alia)?.relations).toMatchObject([
				{
					id: created.relationId,
					label: 'complice-R7K2',
					visibility: { level: 'chosen_members', members: [{ name: 'Sam' }] }
				}
			]);
			expect(gateway.openEntry(account, worldId, bren)?.relations).toMatchObject([{ label: 'receleur-R7K2' }]);
			expect(gateway.openRelation(account, worldId, created.relationId)).toMatchObject({ label: 'complice-R7K2' });
		}
	});

	it("une extrémité invisible : la Relation, même pour tout le Monde, n'apparaît pas à qui ne voit pas cette Fiche", () => {
		const { gateway, accounts, worldId, members, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const hidden = givenEntry(accounts.tom, 'Ombre-E5W9', {
			visibility: { level: 'chosen_members', memberIds: [members.lea] }
		});
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: hidden,
			label: 'traquée par-E5W9'
		});
		if ('problem' in created) throw new Error(created.problem);

		const excluded = gateway.openEntry(accounts.sam, worldId, alia);
		expect(excluded?.relations).toEqual([]);
		expectNoLeak(excluded, 'E5W9');
		expectNoLeak(excluded, created.relationId);
		expectNoLeak(excluded, hidden);
		expect(gateway.openRelation(accounts.sam, worldId, created.relationId)).toBeNull();

		// Léa (Membre choisi de l'extrémité, Auteur de la Relation), Tom (Auteur de l'extrémité) et le MJ.
		for (const account of [accounts.lea, accounts.tom, accounts.camille]) {
			expect(gateway.openEntry(account, worldId, alia)?.relations).toMatchObject([
				{ id: created.relationId, other: { id: hidden, name: 'Ombre-E5W9' } }
			]);
		}
	});

	it("l'Auteur de la Relation ne la voit plus quand une extrémité lui devient invisible", () => {
		const { gateway, accounts, worldId, members, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const kindId = gateway.openWorld(accounts.tom, worldId)!.kinds[0].id;
		const shared = { name: 'Bren', kindId, aliases: [], text: emptyDoc };
		const bren = givenEntry(accounts.tom, 'Bren', {
			visibility: { level: 'chosen_members', memberIds: [members.lea] }
		});
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'Q3V8'
		});
		if ('problem' in created) throw new Error(created.problem);

		gateway.saveEntry(
			accounts.tom,
			worldId,
			bren,
			asOpened(
				{ ...shared, visibility: { level: 'author_and_gm', memberIds: [] } },
				gateway.openEntry(accounts.tom, worldId, bren)
			)
		);

		const opened = gateway.openEntry(accounts.lea, worldId, alia);
		expect(opened?.relations).toEqual([]);
		expectNoLeak(opened, 'Q3V8');
		expect(gateway.openRelation(accounts.lea, worldId, created.relationId)).toBeNull();
		expect(
			gateway.saveRelation(
				accounts.lea,
				worldId,
				created.relationId,
				asOpened({ label: 'x' }, gateway.openRelation(accounts.lea, worldId, created.relationId))
			)
		).toEqual({ problem: 'not-found' });
		expect(gateway.deleteRelation(accounts.lea, worldId, created.relationId)).toEqual({ problem: 'not-found' });
		expect(gateway.openEntry(accounts.camille, worldId, alia)?.relations).toMatchObject([{ label: 'Q3V8' }]);
	});
});

describe('modifier et supprimer une Relation', () => {
	it('tout Membre qui la voit modifie ses libellés ; chaque enregistrement crée une Version', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'sœur de',
			inverseLabel: 'frère de'
		});
		if ('problem' in created) throw new Error(created.problem);

		const first = gateway.saveRelation(
			accounts.tom,
			worldId,
			created.relationId,
			asOpened(
				{
					label: 'demi-sœur de',
					inverseLabel: 'demi-frère de'
				},
				gateway.openRelation(accounts.tom, worldId, created.relationId)
			)
		);
		const second = gateway.saveRelation(
			accounts.sam,
			worldId,
			created.relationId,
			asOpened(
				{ label: 'cousine de', inverseLabel: '' },
				gateway.openRelation(accounts.sam, worldId, created.relationId)
			)
		);

		const revisions = [created, first, second].map((r) => ('revisionId' in r ? r.revisionId : JSON.stringify(r)));
		expect(new Set(revisions).size).toBe(3);
		expect(gateway.openRelation(accounts.lea, worldId, created.relationId)).toMatchObject({
			label: 'cousine de',
			inverseLabel: null,
			revisionId: revisions[2],
			from: { id: alia, name: 'Alia' },
			to: { id: bren, name: 'Bren' },
			author: { name: 'Léa' },
			visibility: { level: 'world', members: [] }
		});
		expect(gateway.openEntry(accounts.lea, worldId, bren)?.relations).toMatchObject([
			{ label: 'cousine de', reversed: true, other: { name: 'Alia' } }
		]);
	});

	it("change sa Visibilité, relative à son Auteur ; s'en exclure demande confirmation", () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'alliée de'
		});
		if ('problem' in created) throw new Error(created.problem);
		const secret = { label: 'alliée de', visibility: { level: 'author_and_gm' as const, memberIds: [] } };

		expect(
			gateway.saveRelation(
				accounts.tom,
				worldId,
				created.relationId,
				asOpened(secret, gateway.openRelation(accounts.tom, worldId, created.relationId))
			)
		).toEqual({
			problem: 'self-exclusion-unconfirmed'
		});
		expect(gateway.openEntry(accounts.tom, worldId, alia)?.relations).toHaveLength(1);

		const saved = gateway.saveRelation(
			accounts.tom,
			worldId,
			created.relationId,
			asOpened(
				{ ...secret, confirmSelfExclusion: true },
				gateway.openRelation(accounts.tom, worldId, created.relationId)
			)
		);
		expect(saved).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.tom, worldId, alia)?.relations).toEqual([]);
		expect(gateway.openEntry(accounts.lea, worldId, alia)?.relations).toMatchObject([
			{ visibility: { level: 'author_and_gm' }, author: { name: 'Léa' } }
		]);

		// Sans Visibilité envoyée, la Relation garde la sienne.
		gateway.saveRelation(
			accounts.lea,
			worldId,
			created.relationId,
			asOpened({ label: 'amie de' }, gateway.openRelation(accounts.lea, worldId, created.relationId))
		);
		expect(gateway.openRelation(accounts.lea, worldId, created.relationId)).toMatchObject({
			label: 'amie de',
			visibility: { level: 'author_and_gm' }
		});
		expect(gateway.openRelation(accounts.tom, worldId, created.relationId)).toBeNull();
	});

	it('refuse un libellé vide à l’enregistrement, sans rien changer', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'alliée de'
		});
		if ('problem' in created) throw new Error(created.problem);

		expect(
			gateway.saveRelation(
				accounts.lea,
				worldId,
				created.relationId,
				asOpened({ label: '' }, gateway.openRelation(accounts.lea, worldId, created.relationId))
			)
		).toEqual({
			problem: 'relation-label-required'
		});
		expect(gateway.openRelation(accounts.lea, worldId, created.relationId)?.revisionId).toBe(created.revisionId);
	});

	it('une Relation supprimée disparaît des deux Fiches pour tous, et devient introuvable', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'alliée de'
		});
		if ('problem' in created) throw new Error(created.problem);

		expect(gateway.deleteRelation(accounts.tom, worldId, created.relationId)).toEqual({ ok: true });

		for (const account of [accounts.lea, accounts.tom, accounts.camille]) {
			expect(gateway.openEntry(account, worldId, alia)?.relations).toEqual([]);
			expect(gateway.openEntry(account, worldId, bren)?.relations).toEqual([]);
			expect(gateway.openRelation(account, worldId, created.relationId)).toBeNull();
		}
		expect(
			gateway.saveRelation(
				accounts.lea,
				worldId,
				created.relationId,
				asOpened({ label: 'x' }, gateway.openRelation(accounts.lea, worldId, created.relationId))
			)
		).toEqual({ problem: 'not-found' });
		expect(gateway.deleteRelation(accounts.lea, worldId, created.relationId)).toEqual({ problem: 'not-found' });
	});

	it("une Relation inexistante, d'un autre Monde ou d'un Monde dont on n'est pas Membre est introuvable", () => {
		const { gateway, accounts, worldId, givenEntry, givenWorld } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'alliée de'
		});
		if ('problem' in created) throw new Error(created.problem);
		const otherWorldId = givenWorld(accounts.lea, 'Ailleurs', 'Léa');
		// Tous les comptes fictifs sont Membres ici : un compte sans Membre dans ce Monde.
		const outsider: Account = { id: 'compte-hors-du-monde' };

		for (const [account, world, relationId] of [
			[accounts.lea, worldId, 'relation-qui-n-existe-pas'],
			[accounts.lea, otherWorldId, created.relationId],
			[outsider, worldId, created.relationId]
		] as const) {
			expect(gateway.openRelation(account, world, relationId)).toBeNull();
			expect(
				gateway.saveRelation(
					account,
					world,
					relationId,
					asOpened({ label: 'x' }, gateway.openRelation(account, world, relationId))
				)
			).toEqual({ problem: 'not-found' });
			expect(gateway.deleteRelation(account, world, relationId)).toEqual({ problem: 'not-found' });
		}
		expect(gateway.createRelation(outsider, worldId, { fromEntryId: alia, toEntryId: bren, label: 'x' })).toEqual({
			problem: 'not-found'
		});
		expect(gateway.openRelation(accounts.lea, worldId, created.relationId)?.revisionId).toBe(created.revisionId);
	});
});
