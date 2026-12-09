import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { createTestBed } from './testing/test-bed.ts';
import type { Account, EntryInput, NoteInput, RelationInput } from './world-gateway.ts';

// Les Conflits (ADR 0002) : deux Membres qui modifient le même élément ne s'écrasent
// jamais en silence. Chaque enregistrement porte la Version de départ.

type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

function p(text: string): Block {
	return { type: 'paragraph', content: [{ type: 'text', text }] };
}

function doc(...blocks: Block[]) {
	return { type: 'doc', content: blocks };
}

/** Le texte tel qu'on le lit : une ligne par paragraphe, les passages entre crochets. */
function outline(text: JSONContent): string[] {
	return (text.content ?? []).map((block) =>
		block.type === 'restrictedPassage'
			? `[${outline(block).join(' / ')}]`
			: (block.content ?? []).map((t) => t.text ?? '').join('')
	);
}

/** Un Monde dont Camille est la MJ, avec Léa, Tom et Sam, et de quoi y créer une Fiche. */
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

	/** Crée une Fiche qui doit être acceptée ; rend son identifiant et sa première Version. */
	function givenEntry(account: Account, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: doc(p('Forgeron du village.')),
			...input
		});
		if ('problem' in created) throw new Error(created.problem);
		return created;
	}

	/** Ce que le Membre renvoie de la Fiche telle qu'il l'a ouverte, avec `changes` par-dessus. */
	function editedFrom(account: Account, entryId: string, changes: Partial<EntryInput> = {}) {
		const opened = gateway.openEntry(account, worldId, entryId)!;
		return {
			name: opened.name,
			kindId: opened.kind.id,
			aliases: opened.aliases,
			text: opened.text,
			baseRevisionId: opened.revisionId,
			...changes
		};
	}

	return { ...bed, worldId, members, kinds: { personnage, lieu }, givenEntry, editedFrom };
}

describe("le Conflit d'une Fiche", () => {
	it('deux Membres modifient le texte depuis la même Version : le second est refusé sans rien écraser', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const leaDraft = editedFrom(accounts.lea, entryId, { text: doc(p('Forgeron et frère de Léa.')) });
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });

		const leaSaved = gateway.saveEntry(accounts.lea, worldId, entryId, leaDraft);
		const tomSaved = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);

		expect(leaSaved).toHaveProperty('revisionId');
		expect(tomSaved).toMatchObject({ conflict: { elements: ['text'] } });
		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(outline(opened.text)).toEqual(['Forgeron et frère de Léa.']);
		expect(opened.revisionId).toBe('revisionId' in leaSaved && leaSaved.revisionId);
	});
});

describe('des modifications concurrentes sur des éléments différents', () => {
	it("sont toutes gardées, sans avertissement : le texte de l'un, le nom, le Type et les Alias de l'autre", () => {
		const { gateway, accounts, worldId, kinds, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea, { text: doc(p('Forgeron @Alia.')) });
		const leaDraft = editedFrom(accounts.lea, entryId, { text: doc(p('Forgeron et frère de Léa.')) });
		const tomDraft = editedFrom(accounts.tom, entryId, {
			name: 'Bren le Forgeron',
			kindId: kinds.lieu.id,
			aliases: ['le Forgeron']
		});

		expect(gateway.saveEntry(accounts.lea, worldId, entryId, leaDraft)).toHaveProperty('revisionId');
		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');

		const opened = gateway.openEntry(accounts.sam, worldId, entryId)!;
		expect(opened).toMatchObject({ name: 'Bren le Forgeron', kind: kinds.lieu, aliases: ['le Forgeron'] });
		expect(outline(opened.text)).toEqual(['Forgeron et frère de Léa.']);
	});

	it("la Visibilité changée par l'un et le texte par l'autre sont gardés tous les deux", () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const leaDraft = editedFrom(accounts.lea, entryId, {
			visibility: { level: 'chosen_members', memberIds: [members.tom] }
		});
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });

		expect(gateway.saveEntry(accounts.lea, worldId, entryId, leaDraft)).toHaveProperty('revisionId');
		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');

		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(opened.visibility).toMatchObject({ level: 'chosen_members', members: [{ id: members.tom }] });
		expect(outline(opened.text)).toEqual(['Forgeron, ancien soldat.']);
		expect(gateway.openEntry(accounts.sam, worldId, entryId)).toBeNull();
	});

	it("une Illustration donnée pendant que l'autre écrit reste en place", async () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		const sharp = (await import('sharp')).default;
		const png = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a33' } })
			.png()
			.toBuffer();
		expect(await gateway.setIllustration(accounts.lea, worldId, entryId, new Uint8Array(png))).toHaveProperty(
			'revisionId'
		);

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');

		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(opened.illustration).not.toBeNull();
		expect(outline(opened.text)).toEqual(['Forgeron, ancien soldat.']);
	});
});

/** Un Passage restreint nouveau, « Léa et le MJ » si `memberIds` la cite. */
function passage(memberIds: string[], ...blocks: Block[]): Block {
	return { type: 'restrictedPassage', attrs: { visibility: 'chosen_members', memberIds }, content: blocks };
}

function mention(id: string, label: string) {
	return { type: 'mention', attrs: { id, label } };
}

describe('un changement dans un passage que le Membre ne voit pas', () => {
	it("n'est jamais un Conflit pour lui ; le passage changé reste à sa place", () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage([members.lea], p('Secret-7Q2X')))
		});
		const [seenByTom] = gateway.openEntry(accounts.tom, worldId, entryId)!.text.content!;
		const tomDraft = editedFrom(accounts.tom, entryId, {
			text: doc({ ...seenByTom, content: [{ type: 'text', text: 'Forgeron, ancien soldat.' }] } as Block)
		});
		const leaOpened = gateway.openEntry(accounts.lea, worldId, entryId)!;
		const [first, secret] = leaOpened.text.content!;
		const changedSecret = { ...secret, content: [p('Secret-9K4W, frère de Léa.')] };
		expect(
			gateway.saveEntry(accounts.lea, worldId, entryId, {
				...editedFrom(accounts.lea, entryId),
				text: doc(first as Block, changedSecret as Block)
			})
		).toHaveProperty('revisionId');

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');

		expect(outline(gateway.openEntry(accounts.lea, worldId, entryId)!.text)).toEqual([
			'Forgeron, ancien soldat.',
			'[Secret-9K4W, frère de Léa.]'
		]);
	});

	it("pour qui le voit, c'est un Conflit s'il a lui aussi modifié le texte", () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea, {
			text: doc(p('Forgeron du village.'), passage([members.lea], p('Secret-7Q2X')))
		});
		const gmDraft = editedFrom(accounts.camille, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		const leaOpened = gateway.openEntry(accounts.lea, worldId, entryId)!;
		const [first, secret] = leaOpened.text.content!;
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			text: doc(first as Block, { ...secret, content: [p('Secret-9K4W')] } as Block)
		});

		expect(gateway.saveEntry(accounts.camille, worldId, entryId, gmDraft)).toMatchObject({
			conflict: { elements: ['text'] }
		});
	});
});

describe('un texte renvoyé tel qu’il a été ouvert', () => {
	it("ne compte pas comme modifié, même avec une Mention d'une Fiche renommée depuis", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, { name: 'Alia' }).entryId;
		const { entryId } = givenEntry(accounts.lea, {
			text: doc({ type: 'paragraph', content: [mention(alia, 'Alia')] })
		});
		gateway.saveEntry(accounts.lea, worldId, alia, { ...editedFrom(accounts.lea, alia), name: 'Alia la Rousse' });
		const tomDraft = editedFrom(accounts.tom, entryId, { name: 'Bren le Forgeron' });
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			text: doc(p('Frère de Léa.'))
		});

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');
		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(opened.name).toBe('Bren le Forgeron');
		expect(outline(opened.text)).toEqual(['Frère de Léa.']);
	});
});

describe("l'écran de Conflit", () => {
	it("montre la version de l'autre et ses différences, filtrées pour le lecteur", () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea, { text: doc(p('Un'), p('Deux'), p('Trois')) });
		const tomDraft = editedFrom(accounts.tom, entryId, { name: 'Bren le Forgeron', text: doc(p('Un, deux.')) });
		const [un, , trois] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content!;
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			name: 'Bren de la forge',
			text: doc(
				{ ...un, content: [{ type: 'text', text: 'Un !' }] } as Block,
				passage([members.lea], p('Secret-7Q2X')),
				trois as Block,
				p('Quatre')
			)
		});

		const saved = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);

		if (!('conflict' in saved)) throw new Error('un Conflit était attendu');
		const { conflict } = saved;
		expectNoLeak(conflict, 'Secret-7Q2X');
		expectNoLeak(conflict, 'restrictedPassage');
		expect(conflict.revisionId).toBe(gateway.openEntry(accounts.lea, worldId, entryId)!.revisionId);
		expect(conflict.elements).toEqual(['name', 'text']);
		expect(conflict.changed).toEqual(['name', 'text']);
		expect(conflict.theirs.name).toBe('Bren de la forge');
		expect(outline(conflict.theirs.text)).toEqual(['Un !', 'Trois', 'Quatre']);
		expect(conflict.theirs.textChanges).toEqual([
			{ change: 'changed', text: 'Un !' },
			{ change: 'removed', text: 'Deux' },
			{ change: 'same', text: 'Trois' },
			{ change: 'added', text: 'Quatre' }
		]);

		const forLea = gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			baseRevisionId: tomDraft.baseRevisionId,
			text: doc(p('Autre.'))
		});
		if (!('conflict' in forLea)) throw new Error('un Conflit était attendu');
		expect(outline(forLea.conflict.theirs.text)).toEqual(['Un !', '[Secret-7Q2X]', 'Trois', 'Quatre']);
	});

	it('ne parle que des éléments changés depuis la Version ouverte, en Conflit ou non', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			aliases: ['le Forgeron'],
			text: doc(p('Frère de Léa.'))
		});

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toMatchObject({
			conflict: { elements: ['text'], changed: ['aliases', 'text'], theirs: { aliases: ['le Forgeron'] } }
		});
	});
});

describe('après un Conflit', () => {
	it("« garder la mienne » réenregistre par-dessus la Version courante, en gardant les autres éléments de l'autre", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			name: 'Bren le Forgeron',
			text: doc(p('Frère de Léa.'))
		});
		const refused = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);
		if (!('conflict' in refused)) throw new Error('un Conflit était attendu');

		const kept = gateway.saveEntry(accounts.tom, worldId, entryId, {
			...tomDraft,
			overRevisionId: refused.conflict.revisionId
		});

		expect(kept).toHaveProperty('revisionId');
		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(opened.name).toBe('Bren le Forgeron');
		expect(outline(opened.text)).toEqual(['Forgeron, ancien soldat.']);
	});

	it("si quelqu'un enregistre encore entre-temps, c'est un nouveau Conflit", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		gateway.saveEntry(accounts.lea, worldId, entryId, { ...editedFrom(accounts.lea, entryId), text: doc(p('Un.')) });
		const refused = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);
		if (!('conflict' in refused)) throw new Error('un Conflit était attendu');
		gateway.saveEntry(accounts.sam, worldId, entryId, { ...editedFrom(accounts.sam, entryId), text: doc(p('Deux.')) });

		const again = gateway.saveEntry(accounts.tom, worldId, entryId, {
			...tomDraft,
			overRevisionId: refused.conflict.revisionId
		});

		expect(again).toMatchObject({ conflict: { elements: ['text'] } });
		expect(outline(gateway.openEntry(accounts.tom, worldId, entryId)!.text)).toEqual(['Deux.']);
	});
});

describe('un texte qui disparaît pendant qu’on écrit', () => {
	it('devenu invisible ou inexistant, il donne la même réponse « introuvable », sans rien écrire', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Forgeron, ancien soldat.')) });
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			visibility: { level: 'author_and_gm', memberIds: [] }
		});

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toEqual({ problem: 'not-found' });
		expect(gateway.saveEntry(accounts.tom, worldId, 'fiche-qui-n-existe-pas', tomDraft)).toEqual({
			problem: 'not-found'
		});
		expect(outline(gateway.openEntry(accounts.lea, worldId, entryId)!.text)).toEqual(['Forgeron du village.']);
	});
});

describe("le Conflit d'une Note", () => {
	function givenNote() {
		const bed = givenWorldWithMembers();
		const { gateway, accounts, worldId, noteKind } = bed;
		const created = gateway.createNote(accounts.lea, worldId, {
			kindId: noteKind(worldId),
			title: 'Séance 1',
			text: doc(p('On arrive au port.'))
		});
		if ('problem' in created) throw new Error(created.problem);
		const { noteId } = created;
		function noteFrom(account: Account, changes: Partial<NoteInput> = {}) {
			const opened = gateway.openNote(account, worldId, noteId)!;
			return {
				title: opened.title,
				kindId: opened.kind.id,
				text: opened.text,
				baseRevisionId: opened.revisionId,
				...changes
			};
		}
		return { ...bed, noteId, noteFrom };
	}

	it('le titre modifié par deux Membres est un Conflit ; rien ne change', () => {
		const { gateway, accounts, worldId, noteId, noteFrom } = givenNote();
		const tomDraft = noteFrom(accounts.tom, { title: 'Séance 1 : le port' });
		gateway.saveNote(accounts.lea, worldId, noteId, noteFrom(accounts.lea, { title: 'Séance 1 : Port-Sel' }));

		const saved = gateway.saveNote(accounts.tom, worldId, noteId, tomDraft);

		expect(saved).toMatchObject({ conflict: { elements: ['title'], theirs: { title: 'Séance 1 : Port-Sel' } } });
		expect(gateway.openNote(accounts.tom, worldId, noteId)!.title).toBe('Séance 1 : Port-Sel');
	});

	it('le Type changé par deux Membres est un Conflit ; rien ne change', () => {
		const { gateway, accounts, worldId, noteId, noteFrom, noteKind } = givenNote();
		const tomDraft = noteFrom(accounts.tom, { kindId: noteKind(worldId, 'Théorie') });
		gateway.saveNote(accounts.lea, worldId, noteId, noteFrom(accounts.lea, { kindId: noteKind(worldId, 'Séance') }));

		const saved = gateway.saveNote(accounts.tom, worldId, noteId, tomDraft);

		expect(saved).toMatchObject({
			conflict: {
				elements: ['kind'],
				changed: ['kind'],
				theirs: { kind: { id: noteKind(worldId, 'Séance'), name: 'Séance' } }
			}
		});
		expect(gateway.openNote(accounts.tom, worldId, noteId)!.kind.name).toBe('Séance');
	});

	it("le Type de l'un et le titre de l'autre sont gardés tous les deux", () => {
		const { gateway, accounts, worldId, noteId, noteFrom, noteKind } = givenNote();
		const tomDraft = noteFrom(accounts.tom, { title: 'Séance 1 : le port' });
		gateway.saveNote(accounts.lea, worldId, noteId, noteFrom(accounts.lea, { kindId: noteKind(worldId, 'Séance') }));

		expect(gateway.saveNote(accounts.tom, worldId, noteId, tomDraft)).toHaveProperty('revisionId');

		expect(gateway.openNote(accounts.sam, worldId, noteId)).toMatchObject({
			title: 'Séance 1 : le port',
			kind: { name: 'Séance' }
		});
	});

	it("le titre de l'un et le texte de l'autre sont gardés tous les deux", () => {
		const { gateway, accounts, worldId, noteId, noteFrom } = givenNote();
		const tomDraft = noteFrom(accounts.tom, { text: doc(p('On arrive à Port-Sel.')) });
		gateway.saveNote(accounts.lea, worldId, noteId, noteFrom(accounts.lea, { title: 'Séance 1 : le port' }));

		expect(gateway.saveNote(accounts.tom, worldId, noteId, tomDraft)).toHaveProperty('revisionId');

		const opened = gateway.openNote(accounts.sam, worldId, noteId)!;
		expect(opened.title).toBe('Séance 1 : le port');
		expect(outline(opened.text)).toEqual(['On arrive à Port-Sel.']);
	});

	it("la version de l'autre est filtrée pour le lecteur", () => {
		const { gateway, accounts, worldId, members, noteId, noteFrom } = givenNote();
		const tomDraft = noteFrom(accounts.tom, { text: doc(p('Autre chose.')) });
		gateway.saveNote(
			accounts.lea,
			worldId,
			noteId,
			noteFrom(accounts.lea, { text: doc(p('Le port.'), passage([members.lea], p('Secret-7Q2X'))) })
		);

		const saved = gateway.saveNote(accounts.tom, worldId, noteId, tomDraft);

		if (!('conflict' in saved)) throw new Error('un Conflit était attendu');
		expectNoLeak(saved.conflict, 'Secret-7Q2X');
		expect(saved.conflict.theirs.textChanges).toEqual([
			{ change: 'added', text: 'Le port.' },
			{ change: 'removed', text: 'On arrive au port.' }
		]);
	});
});

describe("le Conflit d'une Relation", () => {
	function givenRelation() {
		const bed = givenWorldWithMembers();
		const { gateway, accounts, worldId, givenEntry } = bed;
		const alia = givenEntry(accounts.lea, { name: 'Alia' }).entryId;
		const bren = givenEntry(accounts.lea, { name: 'Bren' }).entryId;
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'sœur de'
		});
		if ('problem' in created) throw new Error(created.problem);
		const { relationId } = created;
		function relationFrom(account: Account, changes: Partial<RelationInput> = {}) {
			const opened = gateway.openRelation(account, worldId, relationId)!;
			return {
				label: opened.label,
				inverseLabel: opened.inverseLabel,
				baseRevisionId: opened.revisionId,
				...changes
			};
		}
		return { ...bed, relationId, relationFrom };
	}

	it('le libellé modifié par deux Membres est un Conflit ; rien ne change', () => {
		const { gateway, accounts, worldId, relationId, relationFrom } = givenRelation();
		const tomDraft = relationFrom(accounts.tom, { label: 'demi-sœur de' });
		gateway.saveRelation(accounts.lea, worldId, relationId, relationFrom(accounts.lea, { label: 'jumelle de' }));

		expect(gateway.saveRelation(accounts.tom, worldId, relationId, tomDraft)).toMatchObject({
			conflict: { elements: ['label'], theirs: { label: 'jumelle de' } }
		});
		expect(gateway.openRelation(accounts.tom, worldId, relationId)!.label).toBe('jumelle de');
	});

	it("le libellé de l'un et le libellé inverse de l'autre sont gardés tous les deux", () => {
		const { gateway, accounts, worldId, relationId, relationFrom } = givenRelation();
		const tomDraft = relationFrom(accounts.tom, { inverseLabel: 'frère de' });
		gateway.saveRelation(accounts.lea, worldId, relationId, relationFrom(accounts.lea, { label: 'jumelle de' }));

		expect(gateway.saveRelation(accounts.tom, worldId, relationId, tomDraft)).toHaveProperty('revisionId');
		expect(gateway.openRelation(accounts.sam, worldId, relationId)).toMatchObject({
			label: 'jumelle de',
			inverseLabel: 'frère de'
		});
	});

	it('supprimée pendant que le Membre la modifie, elle est introuvable', () => {
		const { gateway, accounts, worldId, relationId, relationFrom } = givenRelation();
		const tomDraft = relationFrom(accounts.tom, { label: 'demi-sœur de' });
		gateway.deleteRelation(accounts.lea, worldId, relationId);

		expect(gateway.saveRelation(accounts.tom, worldId, relationId, tomDraft)).toEqual({ problem: 'not-found' });
	});
});

describe("la version de l'autre ne trahit pas une Fiche invisible", () => {
	it("une Mention d'une Fiche que le lecteur ne voit pas n'y est que son nom figé, sans identifiant", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const hidden = givenEntry(accounts.lea, {
			name: 'Alia',
			visibility: { level: 'author_and_gm', memberIds: [] }
		}).entryId;
		const { entryId } = givenEntry(accounts.lea);
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Autre chose.')) });
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			text: doc({ type: 'paragraph', content: [{ type: 'text', text: 'Frère de ' }, mention(hidden, 'Alia')] })
		});

		const saved = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);

		if (!('conflict' in saved)) throw new Error('un Conflit était attendu');
		expectNoLeak(saved.conflict, hidden);
	});
});

describe("l'écran de Conflit, pour chacun", () => {
	it("l'exclu ne reçoit aucune trace du passage ; le Membre choisi, l'Auteur du passage et le MJ le reçoivent", () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea);
		type Who = 'tom' | 'sam' | 'lea' | 'camille';
		const draftOf = (who: Who) => editedFrom(accounts[who], entryId, { text: doc(p(`Brouillon de ${who}.`)) });
		const drafts = { tom: draftOf('tom'), sam: draftOf('sam'), lea: draftOf('lea'), camille: draftOf('camille') };
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			text: doc(p('Forgeron.'), passage([members.sam], p('Secret-7Q2X')))
		});

		const conflictFor = (who: Who) => {
			const saved = gateway.saveEntry(accounts[who], worldId, entryId, drafts[who]);
			if (!('conflict' in saved)) throw new Error(`un Conflit était attendu pour ${who}`);
			return saved.conflict;
		};
		const forTom = conflictFor('tom');
		expectNoLeak(forTom, 'Secret-7Q2X');
		expectNoLeak(forTom, 'restrictedPassage');
		expectNoLeak(forTom, members.sam);
		for (const who of ['sam', 'lea', 'camille'] as const) {
			const conflict = conflictFor(who);
			expect(outline(conflict.theirs.text), who).toEqual(['Forgeron.', '[Secret-7Q2X]']);
			expect(conflict.theirs.textChanges, who).toContainEqual({ change: 'added', text: 'Secret-7Q2X' });
		}
	});
	// Le Membre retiré, lui, n'enregistre rien (« introuvable ») : voir world-gateway.members.spec.ts.
});

describe('une Version de départ qui ne convient pas', () => {
	it("d'une autre Fiche, inconnue ou d'avant que le Membre voie la Fiche : refusée sans rien montrer", () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const other = givenEntry(accounts.lea, { name: 'Alia' });
		const secret = givenEntry(accounts.lea, {
			text: doc(p('Secret-7Q2X')),
			visibility: { level: 'author_and_gm', memberIds: [] }
		});
		gateway.saveEntry(accounts.lea, worldId, secret.entryId, {
			...editedFrom(accounts.lea, secret.entryId),
			text: doc(p('Forgeron.')),
			visibility: { level: 'world', memberIds: [] }
		});
		const tomDraft = editedFrom(accounts.tom, secret.entryId, { text: doc(p('Autre.')) });

		for (const baseRevisionId of [other.revisionId, 'version-inconnue', secret.revisionId]) {
			const saved = gateway.saveEntry(accounts.tom, worldId, secret.entryId, { ...tomDraft, baseRevisionId });
			expect(saved, baseRevisionId).toEqual({ problem: 'unknown-revision' });
		}
		expect(
			gateway.saveEntry(accounts.tom, worldId, secret.entryId, { ...tomDraft, overRevisionId: secret.revisionId })
		).toEqual({ problem: 'unknown-revision' });
	});
});

describe("les différences de l'autre version", () => {
	it('ne montrent pas, comme retiré, un passage que le lecteur voyait et ne voit plus', () => {
		const { gateway, accounts, worldId, members, givenEntry, editedFrom } = givenWorldWithMembers();
		const { entryId } = givenEntry(accounts.lea, {
			text: doc(p('Forgeron.'), passage([members.tom], p('Secret-7Q2X')))
		});
		const tomDraft = editedFrom(accounts.tom, entryId, { text: doc(p('Autre.')) });
		const [first, secret] = gateway.openEntry(accounts.lea, worldId, entryId)!.text.content!;
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			text: doc(first as Block, { ...secret, attrs: { ...secret.attrs, memberIds: [] } } as Block, p('Suite.'))
		});

		const saved = gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft);

		if (!('conflict' in saved)) throw new Error('un Conflit était attendu');
		expectNoLeak(saved.conflict, 'Secret-7Q2X');
	});
});

describe("une Mention d'une Fiche devenue visible depuis l'ouverture", () => {
	it('ne fait pas du texte renvoyé tel quel un texte modifié, et garde son lien', () => {
		const { gateway, accounts, worldId, givenEntry, editedFrom } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, {
			name: 'Alia',
			visibility: { level: 'author_and_gm', memberIds: [] }
		}).entryId;
		const { entryId } = givenEntry(accounts.lea, {
			text: doc({ type: 'paragraph', content: [{ type: 'text', text: 'Frère de ' }, mention(alia, 'Alia')] })
		});
		const tomDraft = editedFrom(accounts.tom, entryId, { name: 'Bren le Forgeron' });
		gateway.saveEntry(accounts.lea, worldId, alia, {
			...editedFrom(accounts.lea, alia),
			visibility: { level: 'world', memberIds: [] }
		});
		gateway.saveEntry(accounts.lea, worldId, entryId, {
			...editedFrom(accounts.lea, entryId),
			aliases: ['le Forgeron']
		});

		expect(gateway.saveEntry(accounts.tom, worldId, entryId, tomDraft)).toHaveProperty('revisionId');
		const [paragraph] = gateway.openEntry(accounts.tom, worldId, entryId)!.text.content!;
		expect(paragraph.content).toContainEqual({ type: 'mention', attrs: { id: alia, label: 'Alia' } });
	});
});
