import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { createTestBed } from './testing/test-bed.ts';
import type { Account, EntryInput } from './world-gateway.ts';

// L'historique : chaque enregistrement crée une Version ; on les liste, on en ouvre une
// telle qu'on la voit, on la restaure. Une Version ancienne ne montre que ce qui était
// visible pour le lecteur à l'époque et aujourd'hui (ADR 0004).

type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

function p(text: string): Block {
	return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function doc(...blocks: Block[]) {
	return { type: 'doc', content: blocks };
}

/** Un Passage restreint nouveau, que la porte reçoit sans Auteur. */
function passage(visibility: string, memberIds: string[], ...blocks: Block[]): Block {
	return { type: 'restrictedPassage', attrs: { visibility, memberIds }, content: blocks };
}

/** Le texte tel qu'on le lit : une ligne par paragraphe, les passages entre crochets. */
function outline(text: JSONContent): string[] {
	return (text.content ?? []).map((block) =>
		block.type === 'restrictedPassage'
			? `[${outline(block).join(' / ')}]`
			: (block.content ?? []).map((t) => t.text ?? t.attrs?.label ?? '').join('')
	);
}

/** Un Monde dont Camille est la MJ, avec Léa, Tom et Sam. */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;

	/** Crée une Fiche qui doit être acceptée ; rend son identifiant. */
	function givenEntry(account: Account, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: doc(p('Forgeron du village.')),
			...input
		});
		if ('problem' in created) throw new Error(created.problem);
		return created.entryId;
	}

	/** Enregistre la Fiche telle que le Membre l'ouvre, avec `changes` par-dessus ; doit être accepté. */
	function saveEntry(account: Account, entryId: string, changes: Partial<EntryInput> = {}) {
		const opened = gateway.openEntry(account, worldId, entryId)!;
		const saved = gateway.saveEntry(account, worldId, entryId, {
			name: opened.name,
			kindId: opened.kind.id,
			aliases: opened.aliases,
			text: opened.text,
			baseRevisionId: opened.revisionId,
			...changes
		});
		if (!('revisionId' in saved)) throw new Error(JSON.stringify(saved));
		return saved.revisionId;
	}

	return { ...bed, worldId, members, kinds: { personnage, lieu }, givenEntry, saveEntry };
}

describe("l'historique d'une Fiche", () => {
	it('liste ses Versions de la plus récente à la plus ancienne, avec le Nom de Membre, la date et les éléments changés', () => {
		const { gateway, accounts, worldId, kinds, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea);
		saveEntry(accounts.tom, entryId, { name: 'Bren le Forgeron', kindId: kinds.lieu.id });
		saveEntry(accounts.lea, entryId, { text: doc(p('Forgeron et frère de Léa.')) });

		const history = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;

		expect(history.map((v) => [v.savedBy.name, v.changed])).toEqual([
			['Léa', ['text']],
			['Tom', ['name', 'kind']],
			['Léa', null]
		]);
		expect(history[0].createdAt).toBeInstanceOf(Date);
		expect(history[0].createdAt.getTime()).toBeGreaterThanOrEqual(history[2].createdAt.getTime());
	});
});

describe("l'historique ne montre que ce qui était visible à l'époque et aujourd'hui", () => {
	it("une Fiche longtemps réservée à son Auteur ne montre aux autres que ses Versions d'après l'élargissement", () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			name: 'Nom-secret-SECRET1',
			visibility: { level: 'author_and_gm', memberIds: [] }
		});
		saveEntry(accounts.lea, entryId, { name: 'Bren', visibility: { level: 'world', memberIds: [] } });
		saveEntry(accounts.tom, entryId, { aliases: ['le Forgeron'] });

		const forSam = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		const forCamille = gateway.listEntryHistory(accounts.camille, worldId, entryId)!;

		expect(forSam.map((v) => v.changed)).toEqual([['aliases'], null]);
		expectNoLeak(forSam, 'SECRET1');
		expect(forCamille.map((v) => v.changed)).toEqual([['aliases'], ['name', 'visibility'], null]);
	});

	it('une Version qui ne change qu’un passage invisible pour le lecteur n’apparaît pas dans son historique', () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('chosen_members', [members.tom], p('Ancien espion.')))
		});
		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		const [first, hidden] = opened.text.content! as Block[];
		saveEntry(accounts.tom, entryId, {
			text: doc(first, { ...hidden, content: [p('Ancien espion-SECRET2 du roi.')] } as Block)
		});

		expect(gateway.listEntryHistory(accounts.sam, worldId, entryId)!.map((v) => v.changed)).toEqual([null]);
		expect(gateway.listEntryHistory(accounts.tom, worldId, entryId)!.map((v) => v.changed)).toEqual([['text'], null]);
		expect(gateway.listEntryHistory(accounts.camille, worldId, entryId)!.map((v) => v.changed)).toEqual([
			['text'],
			null
		]);
	});

	it("un passage resserré depuis disparaît de l'historique de qui ne le voit plus, même pour les Versions où il le voyait", () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('chosen_members', [members.sam], p('Ancien espion.')))
		});
		const [first, shared] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			text: doc(first, { ...shared, content: [p('Ancien espion-SECRET3.')] } as Block)
		});
		saveEntry(accounts.lea, entryId, {
			text: doc(first, {
				...shared,
				attrs: { ...shared.attrs, visibility: 'author_and_gm', memberIds: [] },
				content: [p('Ancien espion-SECRET3.')]
			} as Block)
		});

		const history = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;

		expect(history.map((v) => v.changed)).toEqual([null]);
		expectNoLeak(history, 'SECRET3');
	});

	it('une Fiche invisible et une Fiche inexistante donnent le même « introuvable »', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, { visibility: { level: 'author_and_gm', memberIds: [] } });

		expect(gateway.listEntryHistory(accounts.sam, worldId, entryId)).toBeNull();
		expect(gateway.listEntryHistory(accounts.sam, worldId, 'inexistante')).toBeNull();
		expect(gateway.listEntryHistory(accounts.lea, worldId, entryId)).toHaveLength(1);
	});
});

describe("ouvrir une Version d'une Fiche", () => {
	it('la montre en lecture seule telle que le lecteur la voit : ses éléments et ses passages visibles à l’époque et aujourd’hui', () => {
		const { gateway, accounts, worldId, members, kinds, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			aliases: ['le Forgeron'],
			text: doc(
				p('Forgeron du village.'),
				passage('chosen_members', [members.sam], p('Ancien espion-SECRET4.')),
				passage('chosen_members', [members.tom], p('Neveu du roi-SECRET5.'))
			)
		});
		const [first] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		const [, toSam] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			name: 'Bren le Forgeron',
			kindId: kinds.lieu.id,
			text: doc(p('Maréchal-ferrant.'), {
				...toSam,
				attrs: { ...toSam.attrs, visibility: 'author_and_gm', memberIds: [] }
			} as Block)
		});

		const opened = gateway.openEntryRevision(accounts.sam, worldId, entryId, first.revisionId)!;

		expect(opened).toMatchObject({
			revisionId: first.revisionId,
			savedBy: { name: 'Léa' },
			name: 'Bren',
			kind: kinds.personnage,
			aliases: ['le Forgeron'],
			author: { name: 'Léa' },
			visibility: { level: 'world' },
			latest: false
		});
		expect(outline(opened.text)).toEqual(['Forgeron du village.']);
		expect(opened.passages).toEqual([]);
		expectNoLeak(opened, 'SECRET4');
		expectNoLeak(opened, 'SECRET5');
		expect(opened.latestRevisionId).toBe(gateway.listEntryHistory(accounts.sam, worldId, entryId)![0].revisionId);

		// Le passage de Tom a été retiré depuis : sa dernière Visibilité connue l'inclut toujours.
		const forTom = gateway.openEntryRevision(accounts.tom, worldId, entryId, first.revisionId)!;
		expect(outline(forTom.text)).toEqual(['Forgeron du village.', '[Neveu du roi-SECRET5.]']);
		expectNoLeak(forTom, 'SECRET4');
		const forCamille = gateway.openEntryRevision(accounts.camille, worldId, entryId, first.revisionId)!;
		expect(outline(forCamille.text)).toEqual([
			'Forgeron du village.',
			'[Ancien espion-SECRET4.]',
			'[Neveu du roi-SECRET5.]'
		]);
		expect(forCamille.passages).toHaveLength(2);
	});

	it('une Version que le lecteur ne voyait pas, ou sans différence pour lui, donne « introuvable »', () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			visibility: { level: 'author_and_gm', memberIds: [] },
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion.')))
		});
		saveEntry(accounts.lea, entryId, { visibility: { level: 'chosen_members', memberIds: [members.sam] } });
		const [first, hidden] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			text: doc(first, { ...hidden, content: [p('Ancien espion du roi.')] } as Block)
		});
		const [, widened, created] = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;
		const [hiddenChange] = gateway.listEntryHistory(accounts.camille, worldId, entryId)!;

		expect(gateway.listEntryHistory(accounts.sam, worldId, entryId)!.map((v) => v.revisionId)).toEqual([
			widened.revisionId
		]);
		expect(gateway.openEntryRevision(accounts.sam, worldId, entryId, created.revisionId)).toBeNull();
		expect(gateway.openEntryRevision(accounts.sam, worldId, entryId, hiddenChange.revisionId)).toBeNull();
		expect(gateway.openEntryRevision(accounts.sam, worldId, entryId, 'inexistante')).toBeNull();
		expect(gateway.openEntryRevision(accounts.sam, worldId, entryId, widened.revisionId)).toMatchObject({
			latest: true
		});
	});
});

describe("restaurer une Version d'une Fiche", () => {
	it('crée une nouvelle Version, « restauration », qui reprend la Version entière', () => {
		const { gateway, accounts, worldId, members, kinds, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, { aliases: ['le Forgeron'] });
		const [created] = gateway.listEntryHistory(accounts.tom, worldId, entryId)!;
		saveEntry(accounts.sam, entryId, {
			name: 'Bren le Traître',
			kindId: kinds.lieu.id,
			aliases: [],
			text: doc(p('Vandale.')),
			visibility: { level: 'chosen_members', memberIds: [members.tom, members.sam] }
		});
		const base = gateway.openEntryRevision(accounts.tom, worldId, entryId, created.revisionId)!;

		const restored = gateway.restoreEntryRevision(accounts.tom, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: base.latestRevisionId
		});

		expect(restored).toHaveProperty('revisionId');
		const opened = gateway.openEntry(accounts.lea, worldId, entryId)!;
		expect(opened).toMatchObject({
			name: 'Bren',
			kind: kinds.personnage,
			aliases: ['le Forgeron'],
			visibility: { level: 'world', members: [] }
		});
		expect(outline(opened.text)).toEqual(['Forgeron du village.']);
		const [latest] = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;
		expect(latest).toMatchObject({
			revisionId: 'revisionId' in restored && restored.revisionId,
			savedBy: { name: 'Tom' },
			nature: 'restore',
			changed: ['name', 'kind', 'aliases', 'visibility', 'text']
		});
		expect(gateway.listEntryHistory(accounts.lea, worldId, entryId)).toHaveLength(3);
	});

	it('laisse dans leur état actuel les passages que le lecteur ne voit pas', () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion.')))
		});
		const [created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		const [first, hidden] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			text: doc({ ...first, content: [{ type: 'text', text: 'Maréchal-ferrant.' }] }, {
				...hidden,
				content: [p('Ancien espion du roi.')]
			} as Block)
		});

		const restored = gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: gateway.openEntry(accounts.sam, worldId, entryId)!.revisionId
		});

		expect(restored).toHaveProperty('revisionId');
		expect(outline(gateway.openEntry(accounts.lea, worldId, entryId)!.text)).toEqual([
			'Forgeron du village.',
			'[Ancien espion du roi.]'
		]);
	});

	it("passe par la détection de Conflit : un élément modifié depuis par un autre n'est pas écrasé sans le choisir", () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea);
		saveEntry(accounts.lea, entryId, { name: 'Bren le Forgeron' });
		const [, created] = gateway.listEntryHistory(accounts.tom, worldId, entryId)!;
		const { latestRevisionId } = gateway.openEntryRevision(accounts.tom, worldId, entryId, created.revisionId)!;
		saveEntry(accounts.sam, entryId, { name: 'Bren le Grand' });

		const refused = gateway.restoreEntryRevision(accounts.tom, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: latestRevisionId
		});

		expect(refused).toMatchObject({ conflict: { elements: ['name'], theirs: { name: 'Bren le Grand' } } });
		expect(gateway.openEntry(accounts.tom, worldId, entryId)!.name).toBe('Bren le Grand');

		const forced = gateway.restoreEntryRevision(accounts.tom, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: latestRevisionId,
			overRevisionId: 'conflict' in refused ? refused.conflict.revisionId : ''
		});
		expect(forced).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.tom, worldId, entryId)!.name).toBe('Bren');
	});

	it("une Version hors de l'historique du lecteur ne se restaure pas (« Version inconnue »)", () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			name: 'Nom-SECRET6',
			visibility: { level: 'author_and_gm', memberIds: [] }
		});
		saveEntry(accounts.lea, entryId, { name: 'Bren', visibility: { level: 'world', memberIds: [] } });
		const [, created] = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;

		const refused = gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: gateway.openEntry(accounts.sam, worldId, entryId)!.revisionId
		});

		expect(refused).toEqual({ problem: 'unknown-revision' });
		expect(gateway.openEntry(accounts.sam, worldId, entryId)!.name).toBe('Bren');
	});
});

describe('ce que la restauration reprend', () => {
	it('un passage retiré depuis revient avec son Auteur et sa Visibilité', () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('chosen_members', [members.sam], p('Ancien espion.')))
		});
		const [created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		const [first] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, { text: doc(first) });

		expect(
			gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
				revisionId: created.revisionId,
				baseRevisionId: gateway.openEntry(accounts.sam, worldId, entryId)!.revisionId
			})
		).toHaveProperty('revisionId');
		const opened = gateway.openEntry(accounts.camille, worldId, entryId)!;
		expect(outline(opened.text)).toEqual(['Forgeron du village.', '[Ancien espion.]']);
		expect(opened.passages).toMatchObject([
			{ author: { name: 'Léa' }, visibility: { level: 'chosen_members', members: [{ name: 'Sam' }] } }
		]);
	});

	it('une Mention vers une Fiche que le lecteur ne voit pas garde son lien pour qui la voit', () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, { name: 'Alia', visibility: { level: 'author_and_gm', memberIds: [] } });
		const entryId = givenEntry(accounts.lea, {
			text: doc({
				type: 'paragraph',
				content: [
					{ type: 'text', text: 'Frère de ' },
					{ type: 'mention', attrs: { id: alia, label: 'Alia' } }
				]
			})
		});
		const [created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		saveEntry(accounts.lea, entryId, { text: doc(p('Forgeron.')) });

		expect(
			gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
				revisionId: created.revisionId,
				baseRevisionId: gateway.openEntry(accounts.sam, worldId, entryId)!.revisionId
			})
		).toHaveProperty('revisionId');

		const [paragraph] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content!;
		expect(paragraph.content).toContainEqual({ type: 'mention', attrs: { id: alia, label: 'Alia' } });
		expectNoLeak(gateway.openEntry(accounts.sam, worldId, entryId), alia);
	});

	it("l'Illustration de la Version revient, à une nouvelle adresse ; celle d'une Version ancienne se consulte", async () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const sharp = (await import('sharp')).default;
		const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a33' } })
			.png()
			.toBuffer();
		const entryId = givenEntry(accounts.lea);
		await gateway.setIllustration(accounts.lea, worldId, entryId, new Uint8Array(png));
		const oldAddress = gateway.openEntry(accounts.lea, worldId, entryId)!.illustration!;
		gateway.removeIllustration(accounts.lea, worldId, entryId);
		const [removed, illustrated] = gateway.listEntryHistory(accounts.tom, worldId, entryId)!;

		expect(removed.changed).toEqual(['illustration']);
		expect(gateway.openEntryRevision(accounts.tom, worldId, entryId, illustrated.revisionId)).toMatchObject({
			hasIllustration: true
		});
		expect(gateway.openRevisionIllustration(accounts.tom, worldId, entryId, illustrated.revisionId)).toBeInstanceOf(
			Uint8Array
		);
		expect(gateway.openRevisionIllustration(accounts.tom, worldId, entryId, removed.revisionId)).toBeNull();

		gateway.restoreEntryRevision(accounts.tom, worldId, entryId, {
			revisionId: illustrated.revisionId,
			baseRevisionId: removed.revisionId
		});

		const address = gateway.openEntry(accounts.tom, worldId, entryId)!.illustration;
		expect(address).not.toBeNull();
		expect(address).not.toBe(oldAddress);
		expect(gateway.openIllustration(accounts.tom, worldId, entryId, address!)).toBeInstanceOf(Uint8Array);
	});

	it("l'Illustration d'une Version que le lecteur ne voyait pas donne « introuvable »", async () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const sharp = (await import('sharp')).default;
		const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a33' } })
			.png()
			.toBuffer();
		const entryId = givenEntry(accounts.lea, { visibility: { level: 'author_and_gm', memberIds: [] } });
		await gateway.setIllustration(accounts.lea, worldId, entryId, new Uint8Array(png));
		const [secret] = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;
		saveEntry(accounts.lea, entryId, { visibility: { level: 'world', memberIds: [] } });

		expect(gateway.openRevisionIllustration(accounts.lea, worldId, entryId, secret.revisionId)).toBeInstanceOf(
			Uint8Array
		);
		expect(gateway.openRevisionIllustration(accounts.tom, worldId, entryId, secret.revisionId)).toBeNull();
	});
});

describe("l'historique d'une Note", () => {
	/** Une Séance de Léa, puis un enregistrement de Tom qui change le titre, le Type et le texte. */
	function givenEditedNote() {
		const world = givenWorldWithMembers();
		const { gateway, accounts, worldId, members, noteKind } = world;
		const created = gateway.createNote(accounts.lea, worldId, {
			title: 'Séance 1',
			kindId: noteKind(worldId, 'Séance'),
			text: doc(p('Arrivée au village.'), passage('chosen_members', [members.sam], p('Sam a volé-SECRET7 la clé.')))
		});
		if ('problem' in created) throw new Error(created.problem);
		const { noteId } = created;
		const opened = gateway.openNote(accounts.tom, worldId, noteId)!;
		const [first] = opened.text.content! as Block[];
		const saved = gateway.saveNote(accounts.tom, worldId, noteId, {
			title: 'Séance 1 : le village',
			kindId: noteKind(worldId, 'Théorie'),
			text: doc({ ...first, content: [{ type: 'text', text: 'Arrivée au village de nuit.' }] }),
			baseRevisionId: opened.revisionId
		});
		if (!('revisionId' in saved)) throw new Error(JSON.stringify(saved));
		return { ...world, noteId };
	}

	it('liste ses Versions, la plus récente d’abord, avec les éléments changés', () => {
		const { gateway, accounts, worldId, noteId } = givenEditedNote();

		const history = gateway.listNoteHistory(accounts.lea, worldId, noteId)!;

		expect(history.map((v) => [v.savedBy.name, v.changed])).toEqual([
			['Tom', ['title', 'kind', 'text']],
			['Léa', null]
		]);
		expect(gateway.listNoteHistory(accounts.lea, worldId, 'inexistante')).toBeNull();
	});

	it('ouvre une Version telle que le lecteur la voit, puis la restaure en entier sans toucher aux passages qu’il ne voit pas', () => {
		const { gateway, accounts, worldId, noteId } = givenEditedNote();
		const [, created] = gateway.listNoteHistory(accounts.tom, worldId, noteId)!;

		const opened = gateway.openNoteRevision(accounts.tom, worldId, noteId, created.revisionId)!;
		expect(opened).toMatchObject({
			title: 'Séance 1',
			kind: { name: 'Séance' },
			latest: false,
			savedBy: { name: 'Léa' }
		});
		expect(outline(opened.text)).toEqual(['Arrivée au village.']);
		expectNoLeak(opened, 'SECRET7');
		const forSam = gateway.openNoteRevision(accounts.sam, worldId, noteId, created.revisionId)!;
		expect(outline(forSam.text)).toEqual(['Arrivée au village.', '[Sam a volé-SECRET7 la clé.]']);

		const restored = gateway.restoreNoteRevision(accounts.tom, worldId, noteId, {
			revisionId: created.revisionId,
			baseRevisionId: opened.latestRevisionId
		});

		expect(restored).toHaveProperty('revisionId');
		const now = gateway.openNote(accounts.sam, worldId, noteId)!;
		expect(now).toMatchObject({ title: 'Séance 1', kind: { name: 'Séance' } });
		expect(outline(now.text)).toEqual(['Arrivée au village.', '[Sam a volé-SECRET7 la clé.]']);
		expect(gateway.listNoteHistory(accounts.sam, worldId, noteId)![0]).toMatchObject({
			nature: 'restore',
			savedBy: { name: 'Tom' },
			changed: ['title', 'kind', 'text']
		});
	});

	it('la restauration passe par la détection de Conflit', () => {
		const { gateway, accounts, worldId, noteId } = givenEditedNote();
		const [, created] = gateway.listNoteHistory(accounts.tom, worldId, noteId)!;
		const { latestRevisionId } = gateway.openNoteRevision(accounts.tom, worldId, noteId, created.revisionId)!;
		const opened = gateway.openNote(accounts.lea, worldId, noteId)!;
		gateway.saveNote(accounts.lea, worldId, noteId, {
			title: 'Séance 1 bis',
			kindId: opened.kind.id,
			text: opened.text,
			baseRevisionId: opened.revisionId
		});

		expect(
			gateway.restoreNoteRevision(accounts.tom, worldId, noteId, {
				revisionId: created.revisionId,
				baseRevisionId: latestRevisionId
			})
		).toMatchObject({ conflict: { elements: ['title'], theirs: { title: 'Séance 1 bis' } } });
	});
});

describe("l'historique d'une Relation", () => {
	/** Bren et Alia, et une Relation « sœur de » de Léa, réservée à elle et au MJ à sa création. */
	function givenRelation() {
		const world = givenWorldWithMembers();
		const { gateway, accounts, worldId, givenEntry } = world;
		const bren = givenEntry(accounts.lea);
		const alia = givenEntry(accounts.lea, { name: 'Alia' });
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'demi-sœur-SECRET8 de',
			visibility: { level: 'author_and_gm', memberIds: [] }
		});
		if ('problem' in created) throw new Error(created.problem);
		const { relationId } = created;
		/** Enregistre la Relation telle que le Membre l'ouvre, avec `changes` par-dessus. */
		function saveRelation(account: Account, changes: Record<string, unknown>) {
			const opened = gateway.openRelation(account, worldId, relationId)!;
			const saved = gateway.saveRelation(account, worldId, relationId, {
				label: opened.label,
				inverseLabel: opened.inverseLabel,
				baseRevisionId: opened.revisionId,
				...changes
			});
			if (!('revisionId' in saved)) throw new Error(JSON.stringify(saved));
		}
		saveRelation(accounts.lea, { label: 'sœur de', visibility: { level: 'world', memberIds: [] } });
		saveRelation(accounts.tom, { inverseLabel: 'frère de' });
		return { ...world, relationId, saveRelation };
	}

	it('liste ses Versions avec leur contenu, telles que le lecteur les voit', () => {
		const { gateway, accounts, worldId, relationId } = givenRelation();

		const history = gateway.listRelationHistory(accounts.sam, worldId, relationId)!;

		expect(history).toMatchObject([
			{ savedBy: { name: 'Tom' }, changed: ['inverseLabel'], label: 'sœur de', inverseLabel: 'frère de', latest: true },
			{ savedBy: { name: 'Léa' }, changed: null, label: 'sœur de', inverseLabel: null, visibility: { level: 'world' } }
		]);
		expectNoLeak(history, 'SECRET8');
		expect(gateway.listRelationHistory(accounts.camille, worldId, relationId)).toHaveLength(3);
		expect(gateway.listRelationHistory(accounts.sam, worldId, 'inexistante')).toBeNull();
	});

	it('restaure une Version en entier, par une nouvelle Version, avec la détection de Conflit', () => {
		const { gateway, accounts, worldId, relationId, saveRelation } = givenRelation();
		const [latest, widened] = gateway.listRelationHistory(accounts.sam, worldId, relationId)!;
		saveRelation(accounts.lea, { inverseLabel: 'frère aîné de' });

		const refused = gateway.restoreRelationRevision(accounts.sam, worldId, relationId, {
			revisionId: widened.revisionId,
			baseRevisionId: latest.revisionId
		});
		expect(refused).toMatchObject({
			conflict: { elements: ['inverseLabel'], theirs: { inverseLabel: 'frère aîné de' } }
		});

		const [now] = gateway.listRelationHistory(accounts.sam, worldId, relationId)!;
		expect(
			gateway.restoreRelationRevision(accounts.sam, worldId, relationId, {
				revisionId: widened.revisionId,
				baseRevisionId: now.revisionId
			})
		).toHaveProperty('revisionId');
		expect(gateway.openRelation(accounts.lea, worldId, relationId)).toMatchObject({
			label: 'sœur de',
			inverseLabel: null
		});
		expect(gateway.listRelationHistory(accounts.lea, worldId, relationId)![0]).toMatchObject({
			nature: 'restore',
			savedBy: { name: 'Sam' }
		});
		const created = gateway.listRelationHistory(accounts.camille, worldId, relationId)!.at(-1)!;
		expect(
			gateway.restoreRelationRevision(accounts.sam, worldId, relationId, {
				revisionId: created.revisionId,
				baseRevisionId: now.revisionId
			})
		).toEqual({ problem: 'unknown-revision' });
	});
});

describe("un passage invisible à l'époque", () => {
	it("n'apparaît pas dans les Versions d'avant son élargissement, même si le lecteur le voit aujourd'hui", () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion-SECRET9.')))
		});
		const [first, hidden] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			text: doc(first, {
				...hidden,
				attrs: { ...hidden.attrs, visibility: 'chosen_members', memberIds: [members.sam] }
			} as Block)
		});

		const history = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		expect(history.map((v) => v.changed)).toEqual([['text'], null]);
		const created = gateway.openEntryRevision(accounts.sam, worldId, entryId, history[1].revisionId)!;
		expect(outline(created.text)).toEqual(['Forgeron du village.']);
		expectNoLeak(created, 'SECRET9');
	});
});

describe('revue : ce que la restauration et la Version ouverte ne doivent pas faire', () => {
	it("restaurer ne retire pas un passage de la Version que le lecteur ne voyait pas à l'époque mais voit aujourd'hui", () => {
		const { gateway, accounts, worldId, members, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion.')))
		});
		const [first, hidden] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		saveEntry(accounts.lea, entryId, {
			name: 'Bren le Forgeron',
			text: doc(first, {
				...hidden,
				attrs: { ...hidden.attrs, visibility: 'chosen_members', memberIds: [members.sam] }
			} as Block)
		});
		const [latest, created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;

		expect(
			gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
				revisionId: created.revisionId,
				baseRevisionId: latest.revisionId
			})
		).toHaveProperty('revisionId');

		const opened = gateway.openEntry(accounts.camille, worldId, entryId)!;
		expect(opened.name).toBe('Bren');
		expect(outline(opened.text)).toEqual(['Forgeron du village.', '[Ancien espion.]']);
		expect(opened.passages).toMatchObject([{ visibility: { level: 'chosen_members' } }]);
	});

	it("une Version ouverte ne dit rien d'une Version plus récente que le lecteur ne voit pas", () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion.')))
		});
		const [first, hidden] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content! as Block[];
		const hiddenRevision = saveEntry(accounts.lea, entryId, {
			text: doc(first, { ...hidden, content: [p('Ancien espion du roi.')] } as Block)
		});
		const [created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;

		const opened = gateway.openEntryRevision(accounts.sam, worldId, entryId, created.revisionId)!;

		expect(opened.latest).toBe(true);
		expectNoLeak(opened, hiddenRevision);
	});

	it('le Conflit rendu par une restauration ne montre rien de ce que le lecteur ne voit pas', () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion-SECRET10.')))
		});
		saveEntry(accounts.lea, entryId, { name: 'Bren le Forgeron' });
		const [latest, created] = gateway.listEntryHistory(accounts.sam, worldId, entryId)!;
		saveEntry(accounts.lea, entryId, { name: 'Bren le Grand' });

		const refused = gateway.restoreEntryRevision(accounts.sam, worldId, entryId, {
			revisionId: created.revisionId,
			baseRevisionId: latest.revisionId
		});

		expect(refused).toHaveProperty('conflict');
		expectNoLeak(refused, 'SECRET10');
	});

	it("l'Auteur voit tout l'historique de sa Fiche, ses passages réservés compris", () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const entryId = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage('author_and_gm', [], p('Ancien espion.')))
		});
		const [created] = gateway.listEntryHistory(accounts.lea, worldId, entryId)!;

		expect(outline(gateway.openEntryRevision(accounts.lea, worldId, entryId, created.revisionId)!.text)).toEqual([
			'Forgeron du village.',
			'[Ancien espion.]'
		]);
	});

	it("l'historique d'une Relation ne montre pas ses Versions d'un temps où le lecteur ne voyait pas une de ses Fiches", () => {
		const { gateway, accounts, worldId, givenEntry, saveEntry } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea);
		const alia = givenEntry(accounts.lea, { name: 'Alia', visibility: { level: 'author_and_gm', memberIds: [] } });
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'complice-SECRET11 de'
		});
		if ('problem' in created) throw new Error(created.problem);
		const opened = gateway.openRelation(accounts.lea, worldId, created.relationId)!;
		gateway.saveRelation(accounts.lea, worldId, created.relationId, {
			label: 'sœur de',
			baseRevisionId: opened.revisionId
		});
		saveEntry(accounts.lea, alia, { visibility: { level: 'world', memberIds: [] } });
		const relabeled = gateway.openRelation(accounts.lea, worldId, created.relationId)!;
		gateway.saveRelation(accounts.lea, worldId, created.relationId, {
			label: 'sœur de',
			inverseLabel: 'frère de',
			baseRevisionId: relabeled.revisionId
		});

		const history = gateway.listRelationHistory(accounts.sam, worldId, created.relationId)!;

		expect(history.map((v) => v.changed)).toEqual([null]);
		expectNoLeak(history, 'SECRET11');
		expect(gateway.listRelationHistory(accounts.lea, worldId, created.relationId)).toHaveLength(3);
	});
});
