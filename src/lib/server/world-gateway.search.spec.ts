import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { EntryInput, NoteInput, SearchHit } from './world-gateway.ts';
import type { Highlighted } from '../search.ts';
import type { Visibility } from '../visibility.ts';

// La recherche (spec, stories 79 à 89 ; module 4) : vue à travers la porte.

type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

function p(text: string): Block {
	return { type: 'paragraph', content: [{ type: 'text', text }] };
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

/** Un texte surligné tel qu'on le lit : les mots trouvés entre crochets. */
function read(parts: Highlighted): string {
	return parts.map((part) => (part.match ? `[${part.text}]` : part.text)).join('');
}

/** Un résultat tel qu'on le lit dans la liste. */
function line(hit: SearchHit): string {
	if (hit.type === 'note') return `Note ${read(hit.title)}${hit.excerpt ? ` — ${read(hit.excerpt)}` : ''}`;
	const found =
		hit.found && ('alias' in hit.found ? ` (alias ${read(hit.found.alias)})` : ` — ${read(hit.found.excerpt)}`);
	return `${read(hit.name)} · ${hit.kind.name}${found ?? ''}`;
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

	function search(account: keyof typeof accounts, query: string, options?: { limit?: number }) {
		return gateway.search(accounts[account], worldId, query, options)!;
	}

	/** Les résultats tels qu'on les lit. */
	function lines(account: keyof typeof accounts, query: string) {
		return search(account, query).hits.map(line);
	}

	return { ...bed, worldId, members, personnage, lieu, leaAndGm, entry, note, search, lines };
}

describe('ce que trouve la recherche', () => {
	it('chaque mot en préfixe, sans tenir compte des majuscules ni des accents', () => {
		const { entry, lines } = givenWorldWithMembers();
		entry('lea', 'Forgeron');
		entry('lea', 'Éléonore');

		expect(lines('tom', 'forg')).toEqual(['[Forgeron] · Personnage']);
		expect(lines('tom', 'ELEO')).toEqual(['[Éléonore] · Personnage']);
	});
});

describe('tous les mots sont exigés', () => {
	it('dans un même nom, Alias, titre ou segment de texte', () => {
		const { entry, lines } = givenWorldWithMembers();
		entry('lea', 'Bren', { text: doc(p('Il tient la forge du port.')) });
		entry('lea', 'Aldric', { text: doc(p('Le port est calme.')) });

		expect(lines('tom', 'forge port')).toEqual(['Bren · Personnage — Il tient la [forge] du [port].']);
		expect(lines('tom', 'port calme forge')).toEqual([]);
	});
});

describe("l'ordre des résultats", () => {
	it('les Fiches trouvées par le nom, puis par un Alias, puis par le texte, puis les Notes', () => {
		const { entry, note, lines } = givenWorldWithMembers();
		note('lea', 'Séance 3', { text: doc(p('On croise le forgeron au marché.')) });
		entry('lea', 'Bren', { text: doc(p('Il travaille comme forgeron.')) });
		entry('lea', 'Aldric', { aliases: ['Le Forgeron'] });
		entry('lea', 'Forgeron de Brumeval');

		expect(lines('tom', 'forgeron')).toEqual([
			'[Forgeron] de Brumeval · Personnage',
			'Aldric · Personnage (alias Le [Forgeron])',
			'Bren · Personnage — Il travaille comme [forgeron].',
			'Note Séance 3 — On croise le [forgeron] au marché.'
		]);
	});

	it('dans un même niveau, par pertinence', () => {
		const { entry, lines } = givenWorldWithMembers();
		entry('lea', 'Bren', {
			text: doc(p('Une longue histoire de famille, de voyages et de dettes, où passe la forge une fois.'))
		});
		entry('lea', 'Aldric', { text: doc(p('La forge, la forge, toujours la forge.')) });

		expect(lines('tom', 'forge').map((l) => l.split(' ·')[0])).toEqual(['Aldric', 'Bren']);
	});

	it('une Fiche trouvée de plusieurs façons ne paraît qu’une fois, à son meilleur niveau', () => {
		const { entry, lines } = givenWorldWithMembers();
		entry('lea', 'Forgeron', { aliases: ['Forgeron du port'], text: doc(p('Le forgeron.')) });

		expect(lines('tom', 'forgeron')).toEqual(['[Forgeron] · Personnage']);
	});
});

describe("l'extrait", () => {
	it('vient du paragraphe où le mot a été trouvé', () => {
		const { entry, note, lines } = givenWorldWithMembers();
		entry('lea', 'Bren', { text: doc(p('Né au nord.'), p('Il tient la forge.'), p('Il ferme le soir.')) });
		note('lea', 'Séance 3', { text: doc(p('Arrivée.'), p('Bren ferme sa forge.')) });

		expect(lines('tom', 'forge')).toEqual([
			'Bren · Personnage — Il tient la [forge].',
			'Note Séance 3 — Bren ferme sa [forge].'
		]);
	});

	it("d'une Note trouvée par son titre : le titre surligné, sa date, et le début de son texte", () => {
		const { note, search, lines } = givenWorldWithMembers();
		note('lea', 'La forge', { text: doc({ type: 'paragraph' }, p('Rien de neuf.'), p('Sinon la pluie.')) });
		note('lea', 'Forge vide', { text: doc() });

		expect(lines('tom', 'forge').sort()).toEqual(['Note La [forge] — Rien de neuf.', 'Note [Forge] vide']);
		expect(search('tom', 'forge').hits[0]).toMatchObject({
			type: 'note',
			kind: { name: 'Autre' },
			createdAt: expect.any(Date)
		});
	});
});

describe('rien trouvé', () => {
	it('sans mot, ou quand rien ne correspond', () => {
		const { entry, search } = givenWorldWithMembers();
		entry('lea', 'Bren');

		expect(search('tom', 'zzz')).toEqual({ total: 0, hits: [] });
		expect(search('tom', ' « » ')).toEqual({ total: 0, hits: [] });
	});

	it("les caractères de la syntaxe de recherche n'en sont pas", () => {
		const { entry, lines } = givenWorldWithMembers();
		entry('lea', 'Bren');

		expect(lines('tom', '"bre* OR NOT (')).toEqual([]);
		expect(lines('tom', 'bre"')).toEqual(['[Bren] · Personnage']);
	});
});

describe('la limite et le nombre de résultats', () => {
	it('la liste déroulante en montre quelques-uns ; le nombre compte tous ceux du lecteur', () => {
		const { entry, search } = givenWorldWithMembers();
		for (const name of ['Bren', 'Brenna', 'Brenda']) entry('lea', name);

		const results = search('tom', 'bren', { limit: 2 });
		expect(results.total).toBe(3);
		expect(results.hits).toHaveLength(2);
	});
});

describe('la portée', () => {
	it('le Monde courant seulement ; rien pour qui n’en est pas Membre', () => {
		const { gateway, accounts, givenWorld, worldId, entry, lines } = givenWorldWithMembers();
		entry('lea', 'Bren');
		const otherWorldId = givenWorld(accounts.tom, 'Ailleurs', 'Tom');
		const [kind] = gateway.openWorld(accounts.tom, otherWorldId)!.kinds;
		gateway.createEntry(accounts.tom, otherWorldId, { name: 'Brendan', kindId: kind.id, aliases: [], text: doc() });

		expect(lines('tom', 'bren')).toEqual(['[Bren] · Personnage']);
		expect(gateway.search(accounts.lea, otherWorldId, 'bren')).toBeNull();
		expect(worldId).not.toBe(otherWorldId);
	});
});

describe("l'index suit chaque enregistrement", () => {
	it('une Fiche renommée, un Alias retiré, un texte changé, un titre de Note changé', () => {
		const { gateway, accounts, worldId, personnage, entry, note, lines, noteKind } = givenWorldWithMembers();
		const entryId = entry('lea', 'Bren', { aliases: ['Le Forgeron'], text: doc(p('Il tient la forge.')) });
		const noteId = note('lea', 'Séance 3', { text: doc(p('Au port.')) });

		gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened(
				{
					name: 'Aldric',
					kindId: personnage.id,
					aliases: [],
					text: doc(p('Il pêche.'))
				},
				gateway.openEntry(accounts.tom, worldId, entryId)
			)
		);
		gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 4', text: doc(p('En mer.')) },
				gateway.openNote(accounts.tom, worldId, noteId)
			)
		);

		for (const gone of ['bren', 'forgeron', 'forge', 'séance 3', 'port']) expect(lines('sam', gone), gone).toEqual([]);
		expect(lines('sam', 'aldric')).toEqual(['[Aldric] · Personnage']);
		expect(lines('sam', 'pêche')).toEqual(['Aldric · Personnage — Il [pêche].']);
		expect(lines('sam', 'séance 4')).toEqual(['Note [Séance] [4] — En mer.']);
		expect(lines('sam', 'mer')).toEqual(['Note Séance 4 — En [mer].']);
	});
});

describe('rien n’est révélé par la recherche (tests de fuite)', () => {
	it("une Fiche invisible : ni par son nom, ni par un Alias, ni par son texte, ni dans le nombre ; le Membre choisi, l'Auteur et le MJ la trouvent", () => {
		const { entry, search, leaAndGm } = givenWorldWithMembers();
		entry('sam', 'Secret-7Q2X', { aliases: ['Masque-7Q2X'], text: doc(p('Texte-7Q2X')), visibility: leaAndGm });
		entry('sam', 'Bren', { text: doc(p('Rien à voir.')) });

		for (const query of ['secret 7q2x', 'masque', 'texte']) {
			const forTom = search('tom', query);
			expect(forTom, query).toEqual({ total: 0, hits: [] });
			expectNoLeak(forTom, '7Q2X');
		}
		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(search(who, 'secret').total, who).toBe(1);
			expect(search(who, 'masque').total, who).toBe(1);
			expect(search(who, 'texte').total, who).toBe(1);
		}
	});

	it('une Note invisible : ni par son titre, ni par son texte, ni dans le nombre', () => {
		const { note, search } = givenWorldWithMembers();
		note('sam', 'Secret-7Q2X', { text: doc(p('Texte-7Q2X')), visibility: { level: 'author_and_gm', memberIds: [] } });

		for (const query of ['secret', 'texte']) {
			const forTom = search('tom', query);
			expect(forTom, query).toEqual({ total: 0, hits: [] });
			expectNoLeak(forTom, '7Q2X');
			expect(search('lea', query).total, query).toBe(0);
			expect(search('sam', query).total, query).toBe(1);
			expect(search('camille', query).total, query).toBe(1);
		}
	});

	it('un mot présent seulement dans un passage invisible ne fait remonter ni résultat, ni extrait, ni nombre', () => {
		const { entry, note, search, lines, leaAndGm } = givenWorldWithMembers();
		entry('sam', 'Bren', { text: doc(p('Il tient la forge.'), passage(leaAndGm, p('Il cache Secret-7Q2X.'))) });
		note('sam', 'Séance 3', { text: doc(p('Au port.'), passage(leaAndGm, p('Secret-7Q2X'))) });

		const forTom = search('tom', 'secret');
		expect(forTom).toEqual({ total: 0, hits: [] });
		expectNoLeak(forTom, '7Q2X');

		for (const who of ['lea', 'sam', 'camille'] as const) {
			expect(lines(who, 'secret'), who).toEqual([
				'Bren · Personnage — Il cache [Secret]-7Q2X.',
				'Note Séance 3 — [Secret]-7Q2X'
			]);
		}
	});

	it("l'extrait vient du seul segment trouvé : rien d'un passage invisible voisin", () => {
		const { entry, note, search, leaAndGm } = givenWorldWithMembers();
		entry('sam', 'Bren', { text: doc(p('Il tient la forge.'), passage(leaAndGm, p('La forge de Secret-7Q2X.'))) });
		note('sam', 'La forge', { text: doc(passage(leaAndGm, p('Forge et Secret-7Q2X.'))) });

		const forTom = search('tom', 'forge');
		expect(forTom.hits.map(line)).toEqual(['Bren · Personnage — Il tient la [forge].', 'Note La [forge]']);
		expectNoLeak(forTom, '7Q2X');
	});

	it('tous les mots doivent être dans un segment visible : un mot visible et un mot caché ne se combinent pas', () => {
		const { entry, search, leaAndGm } = givenWorldWithMembers();
		entry('sam', 'Bren', { text: doc(p('Il tient la forge.'), passage(leaAndGm, p('Secret-7Q2X.'))) });

		expect(search('tom', 'forge secret')).toEqual({ total: 0, hits: [] });
	});
});

describe('rien n’est révélé par la recherche : le conteneur compte aussi', () => {
	it("l'Auteur d'un passage ne le retrouve pas dans une Fiche ou une Note qu'il ne voit plus", () => {
		const { gateway, accounts, worldId, personnage, entry, note, search, noteKind } = givenWorldWithMembers();
		const onlyMe: Visibility = { level: 'author_and_gm', memberIds: [] };
		const entryId = entry('sam', 'Bren', { text: doc(p('Il tient la forge.')) });
		const noteId = note('sam', 'Séance 3', { text: doc(p('Au port.')) });
		gateway.saveEntry(
			accounts.lea,
			worldId,
			entryId,
			asOpened(
				{
					name: 'Bren',
					kindId: personnage.id,
					aliases: [],
					text: doc(p('Il tient la forge.'), passage(onlyMe, p('Secret-7Q2X')))
				},
				gateway.openEntry(accounts.lea, worldId, entryId)
			)
		);
		gateway.saveNote(
			accounts.lea,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 3', text: doc(p('Au port.'), passage(onlyMe, p('Secret-7Q2X'))) },
				gateway.openNote(accounts.lea, worldId, noteId)
			)
		);
		expect(search('lea', 'secret').total).toBe(2);

		gateway.saveEntry(
			accounts.sam,
			worldId,
			entryId,
			asOpened(
				{
					name: 'Bren',
					kindId: personnage.id,
					aliases: [],
					text: doc(p('Il tient la forge.')),
					visibility: onlyMe
				},
				gateway.openEntry(accounts.sam, worldId, entryId)
			)
		);
		gateway.saveNote(
			accounts.sam,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 3', text: doc(p('Au port.')), visibility: onlyMe },
				gateway.openNote(accounts.sam, worldId, noteId)
			)
		);

		const forLea = search('lea', 'secret');
		expect(forLea).toEqual({ total: 0, hits: [] });
		expectNoLeak(forLea, '7Q2X');
		expect(search('camille', 'secret').total).toBe(2);
	});

	it('le nombre compte les éléments, pas les endroits où le mot a été trouvé', () => {
		const { entry, note, search } = givenWorldWithMembers();
		entry('lea', 'Forgeron', { aliases: ['Forgeron du port'], text: doc(p('Le forgeron.')) });
		note('lea', 'Le forgeron', { text: doc(p('Le forgeron.')) });

		expect(search('tom', 'forgeron').total).toBe(2);
	});
});
