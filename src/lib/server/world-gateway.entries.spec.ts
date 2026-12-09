import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { asOpened, createTestBed } from './testing/test-bed.ts';

/** Un texte d'un paragraphe par ligne, sans identifiants (comme un texte tout neuf). */
function text(...paragraphs: string[]) {
	return {
		type: 'doc',
		content: paragraphs.map((p) => ({ type: 'paragraph', content: [{ type: 'text', text: p }] }))
	};
}

describe('créer et ouvrir une Fiche', () => {
	it('un Membre crée une Fiche avec un nom, un Type, des Alias et un texte, puis la rouvre', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const personnage = gateway.openWorld(accounts.camille, worldId)!.kinds[0];

		const created = gateway.createEntry(accounts.camille, worldId, {
			name: '  Bren  ',
			kindId: personnage.id,
			aliases: ['le Forgeron'],
			text: text('Forgeron du village.')
		});
		if ('problem' in created) throw new Error(created.problem);

		const opened = gateway.openEntry(accounts.camille, worldId, created.entryId);
		expect(opened).toMatchObject({
			id: created.entryId,
			name: 'Bren',
			kind: { id: personnage.id, name: 'Personnage' },
			aliases: ['le Forgeron'],
			revisionId: created.revisionId
		});
		expect(opened?.text.content?.[0].content).toEqual([{ type: 'text', text: 'Forgeron du village.' }]);
	});
});

describe('modifier une Fiche, façon wiki', () => {
	it('tout Membre modifie toute Fiche, et chaque enregistrement crée une nouvelle Version', () => {
		const { gateway, accounts, givenWorld, givenMember } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');
		const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;
		const created = gateway.createEntry(accounts.camille, worldId, {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: text('Forgeron.')
		});
		if ('problem' in created) throw new Error(created.problem);

		const first = gateway.saveEntry(
			accounts.lea,
			worldId,
			created.entryId,
			asOpened(
				{
					name: 'La Forge de Bren',
					kindId: lieu.id,
					aliases: ['la Forge'],
					text: text('Une forge.')
				},
				gateway.openEntry(accounts.lea, worldId, created.entryId)
			)
		);
		const second = gateway.saveEntry(
			accounts.camille,
			worldId,
			created.entryId,
			asOpened(
				{
					name: 'La Forge de Bren',
					kindId: lieu.id,
					aliases: ['la Forge'],
					text: text('Une forge au bord du fleuve.')
				},
				gateway.openEntry(accounts.camille, worldId, created.entryId)
			)
		);

		const revisions = [created, first, second].map((r) => ('revisionId' in r ? r.revisionId : JSON.stringify(r)));
		expect(new Set(revisions).size).toBe(3);
		const opened = gateway.openEntry(accounts.lea, worldId, created.entryId);
		expect(opened).toMatchObject({
			name: 'La Forge de Bren',
			kind: { name: 'Lieu' },
			aliases: ['la Forge'],
			revisionId: revisions[2]
		});
		expect(opened?.text.content?.[0].content?.[0].text).toBe('Une forge au bord du fleuve.');
	});
});

describe('une Fiche introuvable', () => {
	it("une Fiche inexistante, d'un autre Monde ou d'un Monde dont on n'est pas Membre est introuvable, à la lecture comme à l'écriture", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const otherWorldId = givenWorld(accounts.camille, 'Ailleurs', 'Camille');
		const personnage = gateway.openWorld(accounts.camille, worldId)!.kinds[0];
		const input = { name: 'Bren-7Q2X', kindId: personnage.id, aliases: [], text: text('x') };
		const created = gateway.createEntry(accounts.camille, worldId, input);
		if ('problem' in created) throw new Error(created.problem);

		expect(gateway.openEntry(accounts.camille, worldId, 'fiche-qui-n-existe-pas')).toBeNull();
		expect(gateway.openEntry(accounts.camille, otherWorldId, created.entryId)).toBeNull();
		expect(gateway.openEntry(accounts.tom, worldId, created.entryId)).toBeNull();
		for (const [account, world, entryId] of [
			[accounts.camille, worldId, 'fiche-qui-n-existe-pas'],
			[accounts.camille, otherWorldId, created.entryId],
			[accounts.tom, worldId, created.entryId]
		] as const) {
			expect(
				gateway.saveEntry(account, world, entryId, asOpened(input, gateway.openEntry(account, world, entryId)))
			).toEqual({ problem: 'not-found' });
		}
		expect(gateway.createEntry(accounts.tom, worldId, input)).toEqual({ problem: 'not-found' });
		expect(gateway.openEntry(accounts.camille, worldId, created.entryId)?.revisionId).toBe(created.revisionId);
	});

	it('donne à chaque Fiche un identifiant aléatoire', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;

		const ids = ['A', 'B', 'C'].map((name) => {
			const r = gateway.createEntry(accounts.camille, worldId, { name, kindId, aliases: [], text: text() });
			return 'entryId' in r ? r.entryId : r.problem;
		});

		expect(new Set(ids).size).toBe(3);
		for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);
	});
});

describe('ce que la porte refuse dans une Fiche', () => {
	it('refuse un nom vide, un Type absent ou d’un autre Monde et un texte invalide', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const otherWorldId = givenWorld(accounts.camille, 'Ailleurs', 'Camille');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		const foreignKindId = gateway.openWorld(accounts.camille, otherWorldId)!.kinds[0].id;
		const valid = { name: 'Bren', kindId, aliases: [], text: text('x') };

		expect(gateway.createEntry(accounts.camille, worldId, { ...valid, name: '  ' })).toEqual({
			problem: 'entry-name-required'
		});
		for (const bad of ['', 'type-inconnu', foreignKindId]) {
			expect(gateway.createEntry(accounts.camille, worldId, { ...valid, kindId: bad })).toEqual({
				problem: 'kind-required'
			});
		}
		for (const bad of [
			null,
			'du texte',
			{ type: 'paragraph' },
			{ type: 'doc', content: [{ type: 'script', content: [] }] },
			{ type: 'doc', content: [{ type: 'text', text: 'hors paragraphe' }] }
		]) {
			expect(gateway.createEntry(accounts.camille, worldId, { ...valid, text: bad })).toEqual({
				problem: 'invalid-text'
			});
		}
		expect(gateway.listEntries(accounts.camille, worldId)).toEqual([]);
	});
});

describe('la liste des Fiches', () => {
	it('se trie par nom, sans tenir compte de la casse ni des accents, et se filtre par Type', () => {
		const { gateway, accounts, givenWorld, givenMember } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');
		const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;
		for (const [name, kindId] of [
			['zélie', personnage.id],
			['Bren', personnage.id],
			['Écluse', lieu.id],
			['aube', lieu.id],
			['Élise', personnage.id]
		]) {
			gateway.createEntry(accounts.camille, worldId, { name, kindId, aliases: [], text: text() });
		}

		expect(gateway.listEntries(accounts.lea, worldId)?.map((e) => e.name)).toEqual([
			'aube',
			'Bren',
			'Écluse',
			'Élise',
			'zélie'
		]);
		expect(gateway.listEntries(accounts.lea, worldId, { kindId: lieu.id })).toEqual([
			expect.objectContaining({ name: 'aube', kind: { id: lieu.id, name: 'Lieu' } }),
			expect.objectContaining({ name: 'Écluse', kind: { id: lieu.id, name: 'Lieu' } })
		]);
	});

	it("ne montre rien à qui n'est pas Membre du Monde", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		gateway.createEntry(accounts.camille, worldId, { name: 'Bren', kindId, aliases: [], text: text() });

		expect(gateway.listEntries(accounts.tom, worldId)).toBeNull();
	});
});

describe('les Alias', () => {
	it("s'ajoutent, se modifient et se retirent ; les vides et les doublons sont écartés", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		const base = { name: 'Bren', kindId, text: text() };
		const created = gateway.createEntry(accounts.camille, worldId, {
			...base,
			aliases: [' le Forgeron ', '', '  ', 'LE FORGERON', 'Bren le Rouge']
		});
		if ('problem' in created) throw new Error(created.problem);
		const aliasesNow = () => gateway.openEntry(accounts.camille, worldId, created.entryId)?.aliases;
		expect(aliasesNow()).toEqual(['le Forgeron', 'Bren le Rouge']);

		gateway.saveEntry(
			accounts.camille,
			worldId,
			created.entryId,
			asOpened(
				{
					...base,
					aliases: ['le Forgeron', 'Bren le Roux', 'le Vieux']
				},
				gateway.openEntry(accounts.camille, worldId, created.entryId)
			)
		);
		expect(aliasesNow()).toEqual(['le Forgeron', 'Bren le Roux', 'le Vieux']);

		gateway.saveEntry(
			accounts.camille,
			worldId,
			created.entryId,
			asOpened({ ...base, aliases: [] }, gateway.openEntry(accounts.camille, worldId, created.entryId))
		);
		expect(aliasesNow()).toEqual([]);
	});
});

describe('les identifiants de paragraphe', () => {
	const idsOf = (doc: JSONContent | undefined) => (doc?.content ?? []).map((b) => b.attrs?.id);

	it('chaque paragraphe reçoit un identifiant aléatoire, qui survit aux enregistrements suivants', () => {
		const { gateway, accounts, givenWorld, givenMember } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		const created = gateway.createEntry(accounts.camille, worldId, {
			name: 'Bren',
			kindId,
			aliases: [],
			text: text('Un.', 'Deux.', 'Trois.')
		});
		if ('problem' in created) throw new Error(created.problem);
		const before = gateway.openEntry(accounts.lea, worldId, created.entryId)!.text;
		const [one, two, three] = idsOf(before);
		expect(new Set([one, two, three]).size).toBe(3);
		for (const id of [one, two, three]) expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);

		// Léa modifie le deuxième, retire le premier et ajoute un paragraphe neuf à la fin.
		const [, second, third] = before.content!;
		gateway.saveEntry(
			accounts.lea,
			worldId,
			created.entryId,
			asOpened(
				{
					name: 'Bren',
					kindId,
					aliases: [],
					text: {
						type: 'doc',
						content: [
							{ ...second, content: [{ type: 'text', text: 'Deux, revu.' }] },
							third,
							{ type: 'paragraph', content: [{ type: 'text', text: 'Quatre.' }] }
						]
					}
				},
				gateway.openEntry(accounts.lea, worldId, created.entryId)
			)
		);

		const after = idsOf(gateway.openEntry(accounts.camille, worldId, created.entryId)!.text);
		expect(after.slice(0, 2)).toEqual([two, three]);
		expect(after[2]).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect([one, two, three]).not.toContain(after[2]);
	});

	it('un identifiant en double ou mal formé est remplacé, sans toucher au premier', () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const kindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		const kept = 'AAAAAAAAAAAAAAAAAAAAAA';
		const paragraph = (id: string, t: string) => ({
			type: 'paragraph',
			attrs: { id },
			content: [{ type: 'text', text: t }]
		});

		const created = gateway.createEntry(accounts.camille, worldId, {
			name: 'Bren',
			kindId,
			aliases: [],
			text: { type: 'doc', content: [paragraph(kept, 'Un.'), paragraph(kept, 'Copie.'), paragraph('"><b>', 'Trois.')] }
		});
		if ('problem' in created) throw new Error(created.problem);

		const ids = idsOf(gateway.openEntry(accounts.camille, worldId, created.entryId)!.text);
		expect(ids[0]).toBe(kept);
		expect(new Set(ids).size).toBe(3);
		for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{22}$/);
	});
});

describe('ajouter un Type', () => {
	it('tout Membre ajoute un Type au Monde, à la fin de la liste, et peut le donner à une Fiche', () => {
		const { gateway, accounts, givenWorld, givenMember } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');

		const added = gateway.addKind(accounts.lea, worldId, { name: '  Divinité ' });
		if (!('kindId' in added)) throw new Error(added.problem);

		const kinds = gateway.openWorld(accounts.camille, worldId)!.kinds;
		expect(kinds.at(-1)).toEqual({ id: added.kindId, name: 'Divinité' });
		const created = gateway.createEntry(accounts.camille, worldId, {
			name: 'Ysolde',
			kindId: added.kindId,
			aliases: [],
			text: text()
		});
		if ('problem' in created) throw new Error(created.problem);
		expect(gateway.openEntry(accounts.lea, worldId, created.entryId)?.kind.name).toBe('Divinité');
	});

	it("refuse un nom vide ou déjà pris (casse ignorée), et un Monde dont on n'est pas Membre", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		expect(gateway.addKind(accounts.camille, worldId, { name: ' ' })).toEqual({ problem: 'kind-name-required' });
		expect(gateway.addKind(accounts.camille, worldId, { name: 'LIEU' })).toEqual({ problem: 'kind-name-taken' });
		expect(gateway.addKind(accounts.tom, worldId, { name: 'Divinité' })).toEqual({ problem: 'not-found' });
		expect(gateway.openWorld(accounts.camille, worldId)!.kinds).toHaveLength(5);
	});
});
