import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { EntryInput, MentionSuggestion, NoteInput } from './world-gateway.ts';
import type { Visibility } from '../visibility.ts';

// Les Mentions (spec, stories 49 à 57 ; modules 2, 4 et 7) : vues à travers la porte.

type Inline = { type: string; text?: string; attrs?: Record<string, unknown> };
type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

/** Un paragraphe : des morceaux de texte et des Mentions. */
function p(...parts: (string | Inline)[]): Block {
	return {
		type: 'paragraph',
		content: parts.map((part) => (typeof part === 'string' ? { type: 'text', text: part } : part))
	};
}

/** Une Mention telle que l'éditeur l'insère : l'identifiant de la Fiche et son nom. */
function mention(id: string | null, label: string): Inline {
	return { type: 'mention', attrs: { id, label } };
}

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

/** Une suggestion telle qu'on la lit : nom · Type (alias trouvé). */
function line(s: MentionSuggestion) {
	return `${s.name} · ${s.kind.name}${s.alias ? ` (alias ${s.alias})` : ''}`;
}

/** Les Mentions d'un texte reçu, telles qu'on les lit : `@nom→id`, ou `@nom` sans lien. */
function mentionsIn(node: unknown): string[] {
	const { type, attrs, content } = node as {
		type?: string;
		attrs?: { id?: string | null; label?: string };
		content?: unknown[];
	};
	if (type === 'mention') return [attrs?.id ? `@${attrs.label}→${attrs.id}` : `@${attrs?.label}`];
	return (content ?? []).flatMap(mentionsIn);
}

/** Camille est la MJ ; Léa, Tom et Sam sont Membres. */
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
	const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;
	const leaAndGm: Visibility = { level: 'chosen_members', memberIds: [members.lea] };

	function entry(account: keyof typeof accounts, name: string, more: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(accounts[account], worldId, {
			name,
			kindId: personnage.id,
			aliases: [],
			text: doc(),
			...more
		});
		if ('problem' in created) throw new Error(`Fiche refusée : ${created.problem}`);
		return created.entryId;
	}

	function note(account: keyof typeof accounts, title: string, more: Partial<NoteInput> = {}) {
		const created = gateway.createNote(accounts[account], worldId, {
			kindId: noteKind(worldId),
			title,
			text: doc(),
			...more
		});
		if ('problem' in created) throw new Error(`Note refusée : ${created.problem}`);
		return created.noteId;
	}

	function suggest(account: keyof typeof accounts, query: string) {
		return gateway.suggestMentions(accounts[account], worldId, query)!;
	}

	function suggestions(account: keyof typeof accounts, query: string) {
		return suggest(account, query).map(line);
	}

	function openEntry(account: keyof typeof accounts, entryId: string) {
		return gateway.openEntry(accounts[account], worldId, entryId)!;
	}

	function openNote(account: keyof typeof accounts, noteId: string) {
		return gateway.openNote(accounts[account], worldId, noteId)!;
	}

	return {
		...bed,
		worldId,
		members,
		personnage,
		lieu,
		leaAndGm,
		entry,
		note,
		suggest,
		suggestions,
		openEntry,
		openNote
	};
}

describe('les suggestions `@`', () => {
	it('par le nom ou par un Alias, en préfixe, sans casse ni accents : nom, Type et Alias trouvé', () => {
		const { entry, lieu, suggestions } = givenWorldWithMembers();
		entry('lea', 'Bren', { aliases: ['Le Forgeron'] });
		entry('lea', 'Forge de Brumeval', { kindId: lieu.id });
		entry('lea', 'Éléonore');

		expect(suggestions('tom', 'forg')).toEqual(['Forge de Brumeval · Lieu', 'Bren · Personnage (alias Le Forgeron)']);
		expect(suggestions('tom', 'ELEO')).toEqual(['Éléonore · Personnage']);
	});
});

describe('rien n’est révélé par les suggestions `@` (test de fuite)', () => {
	it("une Fiche invisible n'est jamais proposée, ni par son nom ni par un Alias ; le Membre choisi, l'Auteur et le MJ la voient", () => {
		const { gateway, accounts, entry, suggest, suggestions, leaAndGm } = givenWorldWithMembers();
		const secretId = entry('sam', 'Secret-7Q2X', { aliases: ['Masque-7Q2X'], visibility: leaAndGm });
		entry('sam', 'Masquerade');

		for (const query of ['secret', 'masque']) {
			const forTom = suggest('tom', query);
			expectNoLeak(forTom, '7Q2X');
			expectNoLeak(forTom, secretId);
		}
		expect(suggestions('tom', 'masque')).toEqual(['Masquerade · Personnage']);
		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(suggestions(who, 'masque'), who).toEqual([
				'Masquerade · Personnage',
				'Secret-7Q2X · Personnage (alias Masque-7Q2X)'
			]);
		}
		expect(gateway.suggestMentions(accounts.tom, 'un-autre-monde', 'secret')).toBeNull();
	});
});

describe('les Fiches qu’un `@Nom` peut viser (correction sur téléphone)', () => {
	it('celles que le lecteur voit, avec nom et Alias ; jamais une Fiche invisible, ni une Fiche de la Corbeille', () => {
		const { gateway, accounts, worldId, members, entry, leaAndGm } = givenWorldWithMembers();
		const bren = entry('lea', 'Bren', { aliases: ['Le Forgeron'] });
		const secret = entry('sam', 'Secret-7Q2X', { aliases: ['Masque-7Q2X'], visibility: leaAndGm });
		const trashed = entry('lea', 'Jetée');
		expect(gateway.deleteEntry(accounts.lea, worldId, trashed)).toEqual({ ok: true });

		const forTom = gateway.mentionTargets(accounts.tom, worldId);
		expect(forTom).toEqual([{ id: bren, name: 'Bren', aliases: ['Le Forgeron'] }]);
		expectNoLeak(forTom, '7Q2X');
		expectNoLeak(forTom, secret);
		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(
				gateway.mentionTargets(accounts[who], worldId)?.map((t) => t.name),
				who
			).toEqual(['Bren', 'Secret-7Q2X']);
		}

		expect(gateway.mentionTargets(accounts.tom, 'un-autre-monde')).toBeNull();
		expect(gateway.removeMember(accounts.camille, worldId, members.tom)).toEqual({ ok: true });
		expect(gateway.mentionTargets(accounts.tom, worldId)).toBeNull();
	});
});

describe('une Mention à la lecture', () => {
	it('vers une Fiche visible : son identifiant et son nom actuel, même renommée depuis', () => {
		const { gateway, accounts, worldId, personnage, entry, note, openNote } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren', { aliases: ['Le Forgeron'] });
		const noteId = note('lea', 'Séance 3', { text: doc(p('On croise ', mention(brenId, 'Bren'), ' au port.')) });
		gateway.saveEntry(
			accounts.lea,
			worldId,
			brenId,
			asOpened(
				{ name: 'Brennan', kindId: personnage.id, aliases: [], text: doc() },
				gateway.openEntry(accounts.lea, worldId, brenId)
			)
		);

		expect(mentionsIn(openNote('tom', noteId).text)).toEqual([`@Brennan→${brenId}`]);
	});

	it('vers une Fiche invisible : du texte au nom figé, sans son identifiant nulle part (test de fuite)', () => {
		const { gateway, accounts, worldId, personnage, entry, note, openNote, leaAndGm } = givenWorldWithMembers();
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('lea', 'Séance 3', { text: doc(p('On croise ', mention(secretId, 'Masque'), ' au port.')) });
		gateway.saveEntry(
			accounts.sam,
			worldId,
			secretId,
			asOpened(
				{ name: 'Nom-7Q2X', kindId: personnage.id, aliases: [], text: doc() },
				gateway.openEntry(accounts.sam, worldId, secretId)
			)
		);

		const forTom = openNote('tom', noteId);
		expect(mentionsIn(forTom.text)).toEqual(['@Masque']);
		expectNoLeak(forTom, secretId);
		expectNoLeak(forTom, '7Q2X');
		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(mentionsIn(openNote(who, noteId).text), who).toEqual([`@Nom-7Q2X→${secretId}`]);
		}
	});

	it("dans le texte d'une Fiche comme dans celui d'une Note", () => {
		const { entry, openEntry, leaAndGm } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const aldricId = entry('lea', 'Aldric', {
			text: doc(p('Ami de ', mention(brenId, 'Bren'), ' et de ', mention(secretId, 'Masque'), '.'))
		});

		expect(mentionsIn(openEntry('tom', aldricId).text)).toEqual([`@Bren→${brenId}`, '@Masque']);
		expectNoLeak(openEntry('tom', aldricId), secretId);
		expect(mentionsIn(openEntry('lea', aldricId).text)).toEqual([`@Bren→${brenId}`, `@Masque→${secretId}`]);
	});

	it("vers une Fiche qui n'existe pas : du texte, comme pour une Fiche invisible", () => {
		const { note, openNote } = givenWorldWithMembers();
		const noteId = note('lea', 'Séance 3', { text: doc(p(mention('inconnue-1234567890', 'Fantôme'))) });

		expect(mentionsIn(openNote('tom', noteId).text)).toEqual(['@Fantôme']);
		expect(mentionsIn(openNote('lea', noteId).text)).toEqual(['@Fantôme']);
	});
});

describe('enregistrer un texte qui contient des Mentions', () => {
	it('une Mention invisible pour qui enregistre reste intacte pour ceux qui voient la Fiche', () => {
		const { gateway, accounts, worldId, entry, note, openNote, leaAndGm, noteKind } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('lea', 'Séance 3', {
			text: doc(p(mention(secretId, 'Masque'), ' parle à ', mention(brenId, 'Bren'), '.'))
		});

		// Tom renvoie le texte tel qu'il l'a reçu, et ajoute une phrase.
		const received = openNote('tom', noteId).text;
		gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(
				{
					kindId: noteKind(worldId),
					title: 'Séance 3',
					text: { ...received, content: [...received.content!, p('Puis la pluie.')] }
				},
				gateway.openNote(accounts.tom, worldId, noteId)
			)
		);

		expect(mentionsIn(openNote('lea', noteId).text)).toEqual([`@Masque→${secretId}`, `@Bren→${brenId}`]);
		expect(mentionsIn(openNote('tom', noteId).text)).toEqual(['@Masque', `@Bren→${brenId}`]);
	});

	it("on ne peut pas mentionner une Fiche qu'on ne voit pas, même avec son identifiant : la Mention n'a pas de lien", () => {
		const { gateway, accounts, worldId, entry, note, openNote, leaAndGm } = givenWorldWithMembers();
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('tom', 'Séance 3', { text: doc(p(mention(secretId, 'Masque'))) });

		expect(mentionsIn(openNote('lea', noteId).text)).toEqual(['@Masque']);
		expect(gateway.openEntry(accounts.lea, worldId, secretId)!.mentionedIn).toEqual([]);
	});

	it("une Mention sans identifiant ne peut pas se faire passer pour une Mention invisible qui n'était pas là", () => {
		const { entry, note, openNote, leaAndGm } = givenWorldWithMembers();
		entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('tom', 'Séance 3', { text: doc(p(mention(null, 'Masque'))) });

		expect(mentionsIn(openNote('lea', noteId).text)).toEqual(['@Masque']);
	});

	it('une Mention visible garde son lien quand un passage caché mentionne la même Fiche', () => {
		const { gateway, accounts, worldId, entry, note, openNote, leaAndGm, noteKind } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		const noteId = note('lea', 'Séance 3', {
			text: doc(
				p('Voir ', mention(brenId, 'Bren'), '.'),
				passage(leaAndGm, p('Et ', mention(brenId, 'Bren'), ' en secret.'))
			)
		});

		gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 3', text: openNote('tom', noteId).text },
				gateway.openNote(accounts.tom, worldId, noteId)
			)
		);

		expect(mentionsIn(openNote('tom', noteId).text)).toEqual([`@Bren→${brenId}`]);
		expect(mentionsIn(openNote('lea', noteId).text)).toEqual([`@Bren→${brenId}`, `@Bren→${brenId}`]);
	});
});

describe('les Notes qui mentionnent une Fiche', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('chaque Note une fois, la plus récente d’abord ; une Fiche qui la mentionne n’en est pas une', () => {
		const { entry, note, openEntry } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-02-14T20:00:00Z'));
		note('lea', 'Séance 3', { text: doc(p(mention(brenId, 'Bren'), ' et encore ', mention(brenId, 'Bren'))) });
		vi.setSystemTime(new Date('2026-02-21T20:00:00Z'));
		note('lea', 'Séance 4', { text: doc(p('Sans lui.')) });
		vi.setSystemTime(new Date('2026-02-28T20:00:00Z'));
		note('lea', 'Séance 5', { text: doc(p('Retour de ', mention(brenId, 'Bren'))) });
		entry('lea', 'Aldric', { text: doc(p('Ami de ', mention(brenId, 'Bren'))) });

		const mentionedIn = openEntry('tom', brenId).mentionedIn;
		expect(mentionedIn.map((n) => n.title)).toEqual(['Séance 5', 'Séance 3']);
		expect(mentionedIn[0]).toMatchObject({ id: expect.any(String), createdAt: expect.any(Date) });
	});

	it('suivent chaque enregistrement de la Note', () => {
		const { gateway, accounts, worldId, entry, note, openEntry, noteKind } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		const aldricId = entry('lea', 'Aldric');
		const noteId = note('lea', 'Séance 3', { text: doc(p(mention(brenId, 'Bren'))) });

		gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 3', text: doc(p(mention(aldricId, 'Aldric'))) },
				gateway.openNote(accounts.tom, worldId, noteId)
			)
		);

		expect(openEntry('tom', brenId).mentionedIn).toEqual([]);
		expect(openEntry('tom', aldricId).mentionedIn.map((n) => n.title)).toEqual(['Séance 3']);
	});
});

describe('rien n’est révélé par « Notes qui la mentionnent » (tests de fuite)', () => {
	it("une Mention placée seulement dans un passage invisible ne compte pas ; le Membre choisi, l'Auteur et le MJ la voient", () => {
		const { entry, note, openEntry, leaAndGm } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		note('sam', 'Titre-7Q2X', { text: doc(p('Au port.'), passage(leaAndGm, p('Avec ', mention(brenId, 'Bren')))) });

		const forTom = openEntry('tom', brenId);
		expect(forTom.mentionedIn).toEqual([]);
		expectNoLeak(forTom, '7Q2X');
		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(
				openEntry(who, brenId).mentionedIn.map((n) => n.title),
				who
			).toEqual(['Titre-7Q2X']);
		}
	});

	it('une Note invisible ne compte pas, même si sa Mention est hors passage', () => {
		const { entry, note, openEntry, leaAndGm } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		note('sam', 'Titre-7Q2X', { text: doc(p(mention(brenId, 'Bren'))), visibility: leaAndGm });

		const forTom = openEntry('tom', brenId);
		expect(forTom.mentionedIn).toEqual([]);
		expectNoLeak(forTom, '7Q2X');
		expect(openEntry('lea', brenId).mentionedIn.map((n) => n.title)).toEqual(['Titre-7Q2X']);
	});
});

describe('mentionner une Fiche ne la modifie pas', () => {
	it('écrire ou enregistrer une Note qui la mentionne ne lui crée aucune Version', () => {
		const { gateway, accounts, worldId, entry, note, openEntry, noteKind } = givenWorldWithMembers();
		const brenId = entry('lea', 'Bren');
		const before = openEntry('lea', brenId).revisionId;

		const noteId = note('tom', 'Séance 3', { text: doc(p(mention(brenId, 'Bren'))) });
		gateway.saveNote(
			accounts.sam,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 3', text: doc(p(mention(brenId, 'Bren'), '!')) },
				gateway.openNote(accounts.sam, worldId, noteId)
			)
		);

		expect(openEntry('lea', brenId).revisionId).toBe(before);
	});
});

describe('les Mentions dans la recherche', () => {
	it('restent indexées sous leur nom figé : renommer la Fiche ne met pas l’index à jour', () => {
		const { gateway, accounts, worldId, personnage, entry, note } = givenWorldWithMembers();
		const aldricId = entry('lea', 'Aldric');
		note('lea', 'Séance 3', { text: doc(p('On croise ', mention(aldricId, 'Aldric'), '.')) });
		gateway.saveEntry(
			accounts.lea,
			worldId,
			aldricId,
			asOpened(
				{ name: 'Brennan', kindId: personnage.id, aliases: [], text: doc() },
				gateway.openEntry(accounts.lea, worldId, aldricId)
			)
		);

		const titles = (query: string) =>
			gateway.search(accounts.tom, worldId, query)!.hits.map((hit) => (hit.type === 'note' ? 'Note' : 'Fiche'));
		expect(titles('aldric')).toEqual(['Note']);
		expect(titles('brennan')).toEqual(['Fiche']);
	});
});

describe('le nom figé d’une Mention', () => {
	it("ne change pas quand on réenregistre le texte : le nouveau nom d'une Fiche invisible ne fuit pas par l'enregistrement d'un autre", () => {
		const { gateway, accounts, worldId, personnage, entry, note, openNote, leaAndGm, noteKind } =
			givenWorldWithMembers();
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('lea', 'Séance 3', { text: doc(p(mention(secretId, 'Masque'))) });
		gateway.saveEntry(
			accounts.sam,
			worldId,
			secretId,
			asOpened(
				{ name: 'Nom-7Q2X', kindId: personnage.id, aliases: [], text: doc() },
				gateway.openEntry(accounts.sam, worldId, secretId)
			)
		);

		const received = openNote('lea', noteId).text;
		gateway.saveNote(
			accounts.lea,
			worldId,
			noteId,
			asOpened(
				{
					kindId: noteKind(worldId),
					title: 'Séance 3',
					text: { ...received, content: [...received.content!, p('Suite.')] }
				},
				gateway.openNote(accounts.lea, worldId, noteId)
			)
		);

		const forTom = openNote('tom', noteId);
		expect(mentionsIn(forTom.text)).toEqual(['@Masque']);
		expectNoLeak(forTom, '7Q2X');
		expect(gateway.search(accounts.tom, worldId, 'nom 7q2x')!.total).toBe(0);
		expect(mentionsIn(openNote('lea', noteId).text)).toEqual([`@Nom-7Q2X→${secretId}`]);
	});

	it('une Mention nouvelle est figée sous le nom actuel de la Fiche', () => {
		const { entry, note, openNote, leaAndGm } = givenWorldWithMembers();
		const secretId = entry('sam', 'Masque', { visibility: leaAndGm });
		const noteId = note('lea', 'Séance 3', { text: doc(p(mention(secretId, 'Un autre nom'))) });

		expect(mentionsIn(openNote('tom', noteId).text)).toEqual(['@Masque']);
	});
});
