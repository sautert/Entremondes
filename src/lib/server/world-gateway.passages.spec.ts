import type { JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { EntryInput, NoteInput } from './world-gateway.ts';
import type { Visibility } from '../visibility.ts';

// Les Passages restreints (ADR 0004) : vus à travers la porte, pour un Membre exclu, un
// Membre choisi, l'Auteur du passage et le MJ.

type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

/** Un paragraphe. */
function p(text: string): Block {
	return { type: 'paragraph', content: [{ type: 'text', text }] };
}

/** Un Passage restreint ; sans `id`, c'est un passage nouveau. */
function passage(visibility: Visibility, ...blocks: Block[]): Block {
	return {
		type: 'restrictedPassage',
		attrs: { visibility: visibility.level, memberIds: visibility.memberIds },
		content: blocks
	};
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

/**
 * Un Monde dont Camille est la MJ, avec Léa, Tom et Sam pour Membres, et de quoi créer
 * une Fiche ou une Note qui doit être acceptée.
 */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember, noteKind } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		camille: gateway.listMembers(accounts.camille, worldId)![0].id,
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const [personnage] = gateway.openWorld(accounts.camille, worldId)!.kinds;
	const leaAndGm: Visibility = { level: 'chosen_members', memberIds: [members.lea] };

	function entryInput(text: unknown, more: Partial<EntryInput> = {}): EntryInput {
		return { name: 'Bren', kindId: personnage.id, aliases: [], text, ...more };
	}

	function entry(account: keyof typeof accounts, text: unknown, more: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(accounts[account], worldId, entryInput(text, more));
		if ('problem' in created) throw new Error(`Fiche refusée : ${created.problem}`);
		return created.entryId;
	}

	/** Enregistre la Fiche telle que ce Membre l'envoie ; l'enregistrement doit être accepté. */
	function saveEntry(account: keyof typeof accounts, entryId: string, text: unknown, more: Partial<EntryInput> = {}) {
		const saved = gateway.saveEntry(
			accounts[account],
			worldId,
			entryId,
			asOpened(entryInput(text, more), gateway.openEntry(accounts[account], worldId, entryId))
		);
		if ('problem' in saved) throw new Error(`Enregistrement refusé : ${saved.problem}`);
		return saved;
	}

	function textOf(account: keyof typeof accounts, entryId: string) {
		return gateway.openEntry(accounts[account], worldId, entryId)!.text;
	}

	function note(account: keyof typeof accounts, text: unknown, more: Partial<NoteInput> = {}) {
		const created = gateway.createNote(accounts[account], worldId, {
			kindId: noteKind(worldId),
			title: 'Séance 3',
			text,
			...more
		});
		if ('problem' in created) throw new Error(`Note refusée : ${created.problem}`);
		return created.noteId;
	}

	return { ...bed, worldId, members, personnage, leaAndGm, entryInput, entry, saveEntry, textOf, note };
}

describe('lire un texte qui contient un Passage restreint', () => {
	it("sur la page d'une Fiche, l'exclu ne reçoit aucune trace du passage ; le Membre choisi, l'Auteur du passage et le MJ le lisent", () => {
		const { gateway, accounts, worldId, entry, leaAndGm } = givenWorldWithMembers();
		const entryId = entry(
			'sam',
			doc(p('Bren tient la forge.'), passage(leaAndGm, p('Secret-7Q2X')), p('Il ferme le soir.'))
		);

		const forTom = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expectNoLeak(forTom, 'Secret-7Q2X');
		expectNoLeak(forTom, 'restrictedPassage');
		expect(outline(forTom.text)).toEqual(['Bren tient la forge.', 'Il ferme le soir.']);

		for (const who of ['lea', 'sam', 'camille'] as const) {
			const text = gateway.openEntry(accounts[who], worldId, entryId)!.text;
			expect(outline(text), who).toEqual(['Bren tient la forge.', '[Secret-7Q2X]', 'Il ferme le soir.']);
		}
	});
});

describe('lire une Note qui contient un Passage restreint', () => {
	it("l'exclu ne reçoit aucune trace du passage ; le Membre choisi, l'Auteur du passage et le MJ le lisent", () => {
		const { gateway, accounts, worldId, note, leaAndGm } = givenWorldWithMembers();
		const noteId = note('sam', doc(p('On arrive au port.'), passage(leaAndGm, p('Secret-7Q2X'))));

		const forTom = gateway.openNote(accounts.tom, worldId, noteId)!;
		expectNoLeak(forTom, 'Secret-7Q2X');
		expectNoLeak(forTom, 'restrictedPassage');
		expect(outline(forTom.text)).toEqual(['On arrive au port.']);
		expect(forTom.passages).toEqual([]);

		for (const who of ['lea', 'sam', 'camille'] as const) {
			const opened = gateway.openNote(accounts[who], worldId, noteId)!;
			expect(outline(opened.text), who).toEqual(['On arrive au port.', '[Secret-7Q2X]']);
			expect(
				opened.passages.map((s) => s.author.name),
				who
			).toEqual(['Sam']);
		}
	});
});

describe('enregistrer un texte sans voir ses passages', () => {
	it('le passage caché reste à sa place, après le paragraphe qui le précédait', () => {
		const { entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('lea', doc(p('Un'), passage(leaAndGm, p('Secret')), p('Deux')));
		const seen = textOf('tom', entryId);

		saveEntry('tom', entryId, { ...seen, content: [...seen.content!, p('Trois')] });

		expect(outline(textOf('lea', entryId))).toEqual(['Un', '[Secret]', 'Deux', 'Trois']);
	});

	it("si le paragraphe d'ancrage a été effacé, le passage vient après le plus proche paragraphe antérieur qui existe encore", () => {
		const { entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('lea', doc(p('Un'), p('Deux'), passage(leaAndGm, p('Secret')), p('Trois')));
		const [un, , trois] = textOf('tom', entryId).content!;

		saveEntry('tom', entryId, doc(un as Block, trois as Block));

		expect(outline(textOf('lea', entryId))).toEqual(['Un', '[Secret]', 'Trois']);
	});

	it("s'il ne reste aucun paragraphe antérieur, le passage va en tête du texte", () => {
		const { entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('lea', doc(p('Un'), passage(leaAndGm, p('Secret')), p('Deux')));
		const [, deux] = textOf('tom', entryId).content!;

		saveEntry('tom', entryId, doc(p('Nouveau'), deux as Block));

		expect(outline(textOf('lea', entryId))).toEqual(['[Secret]', 'Nouveau', 'Deux']);
	});

	it('des passages consécutifs gardent leur ordre, même quand leur ancre a disparu', () => {
		const { members, entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const samAndGm: Visibility = { level: 'chosen_members', memberIds: [members.sam] };
		const entryId = entry(
			'lea',
			doc(
				p('Un'),
				p('Deux'),
				passage(leaAndGm, p('A')),
				passage(samAndGm, p('B')),
				p('Trois'),
				passage(leaAndGm, p('C'))
			)
		);
		const [un, , trois] = textOf('tom', entryId).content!;

		saveEntry('tom', entryId, doc(un as Block, trois as Block));

		expect(outline(textOf('lea', entryId))).toEqual(['Un', '[A]', '[B]', 'Trois', '[C]']);
	});

	it('un texte vidé garde ses passages cachés, regroupés en tête', () => {
		const { entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('lea', doc(p('Un'), passage(leaAndGm, p('A')), p('Deux'), passage(leaAndGm, p('B'))));

		saveEntry('tom', entryId, doc());

		expect(outline(textOf('lea', entryId))).toEqual(['[A]', '[B]']);
		expect(outline(textOf('tom', entryId))).toEqual(['']);
	});

	it("le passage garde son Auteur et sa Visibilité, même si l'envoi prétend les changer", () => {
		const { gateway, accounts, worldId, members, entry, saveEntry, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('sam', doc(p('Un'), passage(leaAndGm, p('Secret'))));
		const seen = textOf('lea', entryId);
		const [un, secret] = seen.content! as Block[];

		saveEntry('lea', entryId, doc(un, { ...secret, attrs: { ...secret.attrs, authorId: members.lea } }));

		const [shown] = gateway.openEntry(accounts.camille, worldId, entryId)!.passages;
		expect(shown.author.name).toBe('Sam');
		expect(gateway.openEntry(accounts.sam, worldId, entryId)!.passages).toHaveLength(1);
	});
});

describe('toucher à un passage caché', () => {
	it("un envoi qui reprend l'identifiant d'un passage caché ne le touche pas, et ne trahit pas qu'il existe", () => {
		const { gateway, accounts, worldId, members, entry, entryInput, textOf, leaAndGm } = givenWorldWithMembers();
		const entryId = entry('lea', doc(p('Un'), passage(leaAndGm, p('Secret'))));
		const [, hidden] = textOf('lea', entryId).content! as Block[];
		const tomAndGm: Visibility = { level: 'chosen_members', memberIds: [members.tom] };
		const forged = { ...passage(tomAndGm, p('Écrasé')), attrs: { ...hidden.attrs, ...passage(tomAndGm).attrs } };

		const [un] = textOf('tom', entryId).content! as Block[];

		const onHidden = gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened(entryInput(doc(un, forged)), gateway.openEntry(accounts.tom, worldId, entryId))
		);
		const onUnknown = gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened(entryInput(doc(un, passage(tomAndGm, p('Écrasé')))), gateway.openEntry(accounts.tom, worldId, entryId))
		);

		expect(Object.keys(onHidden)).toEqual(Object.keys(onUnknown));
		expect(outline(textOf('camille', entryId))).toEqual(['Un', '[Secret]', '[Écrasé]']);
		const [, written] = gateway.openEntry(accounts.camille, worldId, entryId)!.passages;
		expect(written.author.name).toBe('Tom');
	});
});

describe('la forme des passages', () => {
	it("un passage ne s'imbrique ni dans un autre passage, ni dans une liste", () => {
		const { gateway, accounts, worldId, entryInput, leaAndGm } = givenWorldWithMembers();
		const nested = doc(passage(leaAndGm, passage(leaAndGm, p('Secret'))));
		const inList = doc({
			type: 'bulletList',
			content: [{ type: 'listItem', content: [passage(leaAndGm, p('Secret'))] }]
		});

		for (const text of [nested, inList]) {
			expect(gateway.createEntry(accounts.lea, worldId, entryInput(text))).toEqual({ problem: 'invalid-text' });
		}
	});

	it('un passage « tout le Monde » est refusé : lever la restriction, c’est retirer le passage', () => {
		const { gateway, accounts, worldId, entryInput } = givenWorldWithMembers();
		const text = doc(passage({ level: 'world', memberIds: [] }, p('Pas un secret')));

		expect(gateway.createEntry(accounts.lea, worldId, entryInput(text))).toEqual({ problem: 'invalid-text' });
	});

	it('un passage ne peut pas exclure son Auteur, et ne cite que des Membres du Monde', () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const entryId = entry(
			'tom',
			doc(passage({ level: 'chosen_members', memberIds: [members.lea, 'inconnu'] }, p('Secret')))
		);

		const [shown] = gateway.openEntry(accounts.tom, worldId, entryId)!.passages;
		expect(shown.author.name).toBe('Tom');
		expect(shown.visibility.members.map((m) => m.name)).toEqual(['Léa']);
	});
});

describe('restreindre un texte qui contient des passages', () => {
	it("resserre par intersection ses passages plus larges ; l'élargir ensuite ne les élargit pas", () => {
		const { gateway, accounts, worldId, members, entry, saveEntry, textOf } = givenWorldWithMembers();
		const wide: Visibility = { level: 'chosen_members', memberIds: [members.sam, members.tom] };
		const entryId = entry('lea', doc(p('Un'), passage(wide, p('Secret'))));

		saveEntry('lea', entryId, textOf('lea', entryId), {
			visibility: { level: 'chosen_members', memberIds: [members.tom] }
		});
		const [narrowed] = gateway.openEntry(accounts.lea, worldId, entryId)!.passages;
		expect(narrowed.visibility).toEqual({ level: 'chosen_members', members: [{ id: members.tom, name: 'Tom' }] });

		saveEntry('lea', entryId, textOf('lea', entryId), { visibility: { level: 'world', memberIds: [] } });
		expect(outline(textOf('sam', entryId))).toEqual(['Un']);
		expect(outline(textOf('tom', entryId))).toEqual(['Un', '[Secret]']);
	});

	it('resserre aussi les passages que ne voit pas celui qui restreint le texte', () => {
		const { members, entry, saveEntry, textOf } = givenWorldWithMembers();
		const samAndGm: Visibility = { level: 'chosen_members', memberIds: [members.sam] };
		const entryId = entry('lea', doc(p('Un'), passage(samAndGm, p('Secret'))));

		saveEntry('tom', entryId, textOf('tom', entryId), {
			visibility: { level: 'chosen_members', memberIds: [members.tom] }
		});
		saveEntry('lea', entryId, textOf('lea', entryId), { visibility: { level: 'world', memberIds: [] } });

		expect(outline(textOf('sam', entryId))).toEqual(['Un']);
		expect(outline(textOf('lea', entryId))).toEqual(['Un', '[Secret]']);
	});
});
