import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { NoteInput } from './world-gateway.ts';

/** Un texte d'un paragraphe par ligne. */
function text(...paragraphs: string[]) {
	return {
		type: 'doc',
		content: paragraphs.map((p) => ({ type: 'paragraph', content: [{ type: 'text', text: p }] }))
	};
}

describe('écrire et ouvrir une Note', () => {
	it('un Membre écrit une Note avec un titre et un texte, puis la rouvre', () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		const created = gateway.createNote(accounts.camille, worldId, {
			kindId: noteKind(worldId),
			title: '  Séance 1  ',
			text: text('Les héros arrivent au village.')
		});
		if ('problem' in created) throw new Error(created.problem);

		const opened = gateway.openNote(accounts.camille, worldId, created.noteId);
		expect(opened).toMatchObject({
			id: created.noteId,
			title: 'Séance 1',
			revisionId: created.revisionId,
			visibility: { level: 'world', members: [] }
		});
		expect(opened?.text.content?.[0].content).toEqual([{ type: 'text', text: 'Les héros arrivent au village.' }]);
		expect(created.noteId).toMatch(/^[A-Za-z0-9_-]{22}$/);
	});
});

describe('modifier une Note, façon wiki', () => {
	it('tout Membre modifie toute Note, et chaque enregistrement crée une nouvelle Version', () => {
		const { gateway, accounts, givenWorld, givenMember, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');
		const created = gateway.createNote(accounts.camille, worldId, {
			kindId: noteKind(worldId),
			title: 'Séance 1',
			text: text('Début.')
		});
		if ('problem' in created) throw new Error(created.problem);

		const first = gateway.saveNote(
			accounts.lea,
			worldId,
			created.noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 1 : le village', text: text('Les héros arrivent.') },
				gateway.openNote(accounts.lea, worldId, created.noteId)
			)
		);
		const second = gateway.saveNote(
			accounts.camille,
			worldId,
			created.noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 1 : le village', text: text('Les héros arrivent au village.') },
				gateway.openNote(accounts.camille, worldId, created.noteId)
			)
		);

		const revisions = [created, first, second].map((r) => ('revisionId' in r ? r.revisionId : JSON.stringify(r)));
		expect(new Set(revisions).size).toBe(3);
		const opened = gateway.openNote(accounts.lea, worldId, created.noteId);
		expect(opened).toMatchObject({ title: 'Séance 1 : le village', revisionId: revisions[2] });
		expect(opened?.text.content?.[0].content?.[0].text).toBe('Les héros arrivent au village.');
	});
});

describe('ce que la porte refuse dans une Note', () => {
	it('refuse un titre vide et un texte invalide, sans rien changer', () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const created = gateway.createNote(accounts.camille, worldId, {
			kindId: noteKind(worldId),
			title: 'Séance 1',
			text: text('x')
		});
		if ('problem' in created) throw new Error(created.problem);

		expect(
			gateway.createNote(accounts.camille, worldId, { kindId: noteKind(worldId), title: '  ', text: text('x') })
		).toEqual({
			problem: 'note-title-required'
		});
		expect(
			gateway.createNote(accounts.camille, worldId, { kindId: noteKind(worldId), title: 'Séance 2', text: 'du texte' })
		).toEqual({
			problem: 'invalid-text'
		});
		expect(
			gateway.saveNote(
				accounts.camille,
				worldId,
				created.noteId,
				asOpened(
					{ kindId: noteKind(worldId), title: '', text: text('y') },
					gateway.openNote(accounts.camille, worldId, created.noteId)
				)
			)
		).toEqual({
			problem: 'note-title-required'
		});
		expect(gateway.openNote(accounts.camille, worldId, created.noteId)?.revisionId).toBe(created.revisionId);
	});
});

describe("le Type d'une Note", () => {
	it('une Note a un Type, choisi à sa création et changé à son enregistrement', () => {
		const { gateway, accounts, givenWorld, givenMember, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');

		const created = gateway.createNote(accounts.camille, worldId, {
			title: 'Séance 1',
			kindId: noteKind(worldId, 'Séance'),
			text: text('x')
		});
		if ('problem' in created) throw new Error(created.problem);
		expect(gateway.openNote(accounts.lea, worldId, created.noteId)?.kind).toEqual({
			id: noteKind(worldId, 'Séance'),
			name: 'Séance'
		});

		const saved = gateway.saveNote(
			accounts.lea,
			worldId,
			created.noteId,
			asOpened(
				{
					title: 'Séance 1',
					kindId: noteKind(worldId, 'Théorie'),
					text: text('x')
				},
				gateway.openNote(accounts.lea, worldId, created.noteId)
			)
		);

		expect(saved).toHaveProperty('revisionId');
		expect(gateway.openNote(accounts.camille, worldId, created.noteId)?.kind.name).toBe('Théorie');
	});

	it("refuse une Note sans Type, avec un Type de Fiche ou un Type de Note d'un autre Monde, sans rien changer", () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const otherWorldId = givenWorld(accounts.camille, 'Ailleurs', 'Camille');
		const entryKindId = gateway.openWorld(accounts.camille, worldId)!.kinds[0].id;
		const created = gateway.createNote(accounts.camille, worldId, {
			title: 'Séance 1',
			kindId: noteKind(worldId),
			text: text('x')
		});
		if ('problem' in created) throw new Error(created.problem);

		for (const kindId of ['', entryKindId, noteKind(otherWorldId, 'Séance')]) {
			expect(gateway.createNote(accounts.camille, worldId, { title: 'Séance 2', kindId, text: text('x') })).toEqual({
				problem: 'kind-required'
			});
			const opened = gateway.openNote(accounts.camille, worldId, created.noteId);
			expect(
				gateway.saveNote(
					accounts.camille,
					worldId,
					created.noteId,
					asOpened({ title: 'Séance 1', kindId, text: text('x') }, opened)
				)
			).toEqual({
				problem: 'kind-required'
			});
		}
		expect(gateway.listNotes(accounts.camille, worldId)).toHaveLength(1);
		expect(gateway.openNote(accounts.camille, worldId, created.noteId)?.revisionId).toBe(created.revisionId);
	});
});

describe('ajouter un Type de Note', () => {
	it('tout Membre ajoute un Type de Note, à la fin de la liste des Types de Note, et peut le donner à une Note', () => {
		const { gateway, accounts, givenWorld, givenMember, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		givenMember(worldId, accounts.lea, 'Léa');

		const added = gateway.addNoteKind(accounts.lea, worldId, { name: '  Lieu ' });
		if (!('kindId' in added)) throw new Error(added.problem);

		const world = gateway.openWorld(accounts.camille, worldId)!;
		expect(world.noteKinds.at(-1)).toEqual({ id: added.kindId, name: 'Lieu' });
		expect(world.kinds.filter((k) => k.name === 'Lieu')).toHaveLength(1);
		const created = gateway.createNote(accounts.camille, worldId, {
			title: 'Port-Sel',
			kindId: added.kindId,
			text: text()
		});
		if ('problem' in created) throw new Error(created.problem);
		expect(gateway.openNote(accounts.lea, worldId, created.noteId)?.kind.name).toBe('Lieu');
	});

	it("refuse un nom vide ou déjà pris parmi les Types de Note (casse ignorée), et un Monde dont on n'est pas Membre", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		expect(gateway.addNoteKind(accounts.camille, worldId, { name: ' ' })).toEqual({ problem: 'kind-name-required' });
		expect(gateway.addNoteKind(accounts.camille, worldId, { name: 'séance' })).toEqual({ problem: 'kind-name-taken' });
		expect(gateway.addNoteKind(accounts.tom, worldId, { name: 'Rêve' })).toEqual({ problem: 'not-found' });
		expect(gateway.openWorld(accounts.camille, worldId)!.noteKinds).toHaveLength(4);
	});

	it("un Type de Note ne s'ajoute pas aux Types de Fiche, ni l'inverse", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');

		expect(gateway.addNoteKind(accounts.camille, worldId, { name: 'Rêve' })).toHaveProperty('kindId');
		expect(gateway.addKind(accounts.camille, worldId, { name: 'Rêve' })).toHaveProperty('kindId');
		expect(gateway.addKind(accounts.camille, worldId, { name: 'Bestiaire' })).toHaveProperty('kindId');

		const world = gateway.openWorld(accounts.camille, worldId)!;
		expect(world.noteKinds.map((k) => k.name)).toEqual(['Séance', 'Théorie', 'Réflexion perso', 'Autre', 'Rêve']);
		expect(world.kinds.map((k) => k.name)).toEqual([
			'Personnage',
			'Lieu',
			'Faction',
			'Objet',
			'Événement',
			'Rêve',
			'Bestiaire'
		]);
	});
});

describe('une Note introuvable', () => {
	it("une Note inexistante, d'un autre Monde ou d'un Monde dont on n'est pas Membre est introuvable, à la lecture comme à l'écriture", () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		const otherWorldId = givenWorld(accounts.camille, 'Ailleurs', 'Camille');
		const input = { kindId: noteKind(worldId), title: 'Séance-7Q2X', text: text('x') };
		const created = gateway.createNote(accounts.camille, worldId, input);
		if ('problem' in created) throw new Error(created.problem);

		for (const [account, world, noteId] of [
			[accounts.camille, worldId, 'note-qui-n-existe-pas'],
			[accounts.camille, otherWorldId, created.noteId],
			[accounts.tom, worldId, created.noteId]
		] as const) {
			expect(gateway.openNote(account, world, noteId)).toBeNull();
			expect(
				gateway.saveNote(account, world, noteId, asOpened(input, gateway.openNote(account, world, noteId)))
			).toEqual({ problem: 'not-found' });
		}
		expect(gateway.createNote(accounts.tom, worldId, input)).toEqual({ problem: 'not-found' });
		expect(gateway.openNote(accounts.camille, worldId, created.noteId)?.revisionId).toBe(created.revisionId);
	});
});

describe('la liste des Notes', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("est triée par date, la plus récente d'abord ; modifier une Note ne la déplace pas", () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		vi.useFakeTimers({ toFake: ['Date'] });
		const writtenOn = (date: string, title: string) => {
			vi.setSystemTime(new Date(date));
			const created = gateway.createNote(accounts.camille, worldId, { kindId: noteKind(worldId), title, text: text() });
			if ('problem' in created) throw new Error(created.problem);
			return created.noteId;
		};
		const theory = writtenOn('2026-01-10T20:00:00Z', 'Théorie sur Bren');
		const first = writtenOn('2026-02-14T20:00:00Z', 'Séance 1');
		const second = writtenOn('2026-03-21T20:00:00Z', 'Séance 2');
		vi.setSystemTime(new Date('2026-04-01T20:00:00Z'));
		gateway.saveNote(
			accounts.camille,
			worldId,
			theory,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Théorie sur Bren, revue', text: text() },
				gateway.openNote(accounts.camille, worldId, theory)
			)
		);

		expect(gateway.listNotes(accounts.camille, worldId)).toMatchObject([
			{ id: second, title: 'Séance 2', createdAt: new Date('2026-03-21T20:00:00Z') },
			{ id: first, title: 'Séance 1', createdAt: new Date('2026-02-14T20:00:00Z') },
			{ id: theory, title: 'Théorie sur Bren, revue', createdAt: new Date('2026-01-10T20:00:00Z') }
		]);
	});

	it("donne le Type de chaque Note, et se filtre par Type sans perdre l'ordre", () => {
		const { gateway, accounts, givenWorld, noteKind } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		vi.useFakeTimers({ toFake: ['Date'] });
		const writtenOn = (date: string, title: string, kind: string) => {
			vi.setSystemTime(new Date(date));
			const created = gateway.createNote(accounts.camille, worldId, {
				kindId: noteKind(worldId, kind),
				title,
				text: text()
			});
			if ('problem' in created) throw new Error(created.problem);
			return created.noteId;
		};
		const first = writtenOn('2026-02-14T20:00:00Z', 'Séance 1', 'Séance');
		const theory = writtenOn('2026-03-01T20:00:00Z', 'Théorie sur Bren', 'Théorie');
		const second = writtenOn('2026-03-21T20:00:00Z', 'Séance 2', 'Séance');
		const seance = { id: noteKind(worldId, 'Séance'), name: 'Séance' };

		expect(gateway.listNotes(accounts.camille, worldId)?.map((n) => [n.id, n.kind.name])).toEqual([
			[second, 'Séance'],
			[theory, 'Théorie'],
			[first, 'Séance']
		]);
		expect(gateway.listNotes(accounts.camille, worldId, { kindId: seance.id })).toEqual([
			{ id: second, title: 'Séance 2', kind: seance, createdAt: new Date('2026-03-21T20:00:00Z') },
			{ id: first, title: 'Séance 1', kind: seance, createdAt: new Date('2026-02-14T20:00:00Z') }
		]);
		expect(gateway.listNotes(accounts.camille, worldId, { kindId: noteKind(worldId, 'Autre') })).toEqual([]);
	});

	it("est introuvable pour qui n'est pas Membre du Monde", () => {
		const { gateway, accounts, givenWorld } = createTestBed();
		const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
		expect(gateway.listNotes(accounts.tom, worldId)).toBeNull();
		expect(gateway.countNotes(accounts.tom, worldId)).toBeNull();
	});
});

/**
 * Un Monde dont Camille est la MJ, avec Léa, Tom et Sam pour Membres.
 * `note` écrit une Note qui doit être acceptée et rend son identifiant.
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

	function note(account: keyof typeof accounts, input: Partial<NoteInput> = {}) {
		const created = gateway.createNote(accounts[account], worldId, {
			kindId: noteKind(worldId),
			title: 'Séance 1',
			text: text(),
			...input
		});
		if ('problem' in created) throw new Error(`Note refusée : ${created.problem}`);
		return created.noteId;
	}

	return { ...bed, worldId, members, note };
}

describe('la Visibilité d’une Note', () => {
	it('par défaut, tout le Monde voit la Note', () => {
		const { gateway, accounts, worldId, note } = givenWorldWithMembers();
		const noteId = note('lea');

		for (const who of ['lea', 'tom', 'sam', 'camille'] as const) {
			expect(gateway.openNote(accounts[who], worldId, noteId), who).not.toBeNull();
		}
	});

	it("« l'Auteur et le MJ » : seuls l'Auteur et le MJ l'ouvrent ; pour les autres, elle est introuvable comme une adresse inexistante", () => {
		const { gateway, accounts, worldId, note } = givenWorldWithMembers();
		const noteId = note('lea', { visibility: { level: 'author_and_gm', memberIds: [] } });

		expect(gateway.openNote(accounts.lea, worldId, noteId)).not.toBeNull();
		expect(gateway.openNote(accounts.camille, worldId, noteId)).not.toBeNull();
		expect(gateway.openNote(accounts.tom, worldId, noteId)).toBeNull();
		expect(gateway.openNote(accounts.tom, worldId, noteId)).toEqual(
			gateway.openNote(accounts.tom, worldId, 'note-qui-n-existe-pas')
		);
	});

	it("donne l'Auteur et les Membres choisis, par leur Nom de Membre, sans jamais citer l'Auteur parmi eux", () => {
		const { gateway, accounts, worldId, members, note } = givenWorldWithMembers();
		const noteId = note('lea', { visibility: { level: 'chosen_members', memberIds: [members.tom, members.lea] } });

		expect(gateway.openNote(accounts.tom, worldId, noteId)).toMatchObject({
			author: { id: members.lea, name: 'Léa', isGameMaster: false },
			visibility: { level: 'chosen_members', members: [{ id: members.tom, name: 'Tom' }] }
		});
	});

	it('refuse un niveau inconnu', () => {
		const { gateway, accounts, worldId, noteKind } = givenWorldWithMembers();

		expect(
			gateway.createNote(accounts.lea, worldId, {
				kindId: noteKind(worldId),
				title: 'Séance 1',
				text: text(),
				visibility: { level: 'personne' as never, memberIds: [] }
			})
		).toEqual({ problem: 'invalid-visibility' });
	});
});

describe('écrire sur une Note invisible', () => {
	it("reçoit la même réponse « introuvable » qu'une Note inexistante, et ne change rien", () => {
		const { gateway, accounts, worldId, note, noteKind } = givenWorldWithMembers();
		const noteId = note('lea', { title: 'Secret-7Q2X', visibility: { level: 'author_and_gm', memberIds: [] } });
		const before = gateway.openNote(accounts.lea, worldId, noteId);
		const input = {
			kindId: noteKind(worldId),
			title: 'Écrasé',
			text: text('x'),
			visibility: { level: 'world' as const, memberIds: [] }
		};

		const onInvisible = gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(input, gateway.openNote(accounts.tom, worldId, noteId))
		);
		const onMissing = gateway.saveNote(
			accounts.tom,
			worldId,
			'note-qui-n-existe-pas',
			asOpened(input, gateway.openNote(accounts.tom, worldId, 'note-qui-n-existe-pas'))
		);

		expect(onInvisible).toEqual({ problem: 'not-found' });
		expect(onInvisible).toEqual(onMissing);
		expect(gateway.openNote(accounts.lea, worldId, noteId)).toEqual(before);
	});
});

describe('changer la Visibilité d’une Note', () => {
	it("tout Membre qui la voit la change, sans pouvoir en exclure l'Auteur", () => {
		const { gateway, accounts, worldId, members, note, noteKind } = givenWorldWithMembers();
		const noteId = note('lea');

		const saved = gateway.saveNote(
			accounts.tom,
			worldId,
			noteId,
			asOpened(
				{
					kindId: noteKind(worldId),
					title: 'Séance 1',
					text: text(),
					visibility: { level: 'chosen_members', memberIds: [members.tom] }
				},
				gateway.openNote(accounts.tom, worldId, noteId)
			)
		);

		expect(saved).toHaveProperty('revisionId');
		expect(gateway.openNote(accounts.lea, worldId, noteId), "l'Auteure").not.toBeNull();
		expect(gateway.openNote(accounts.sam, worldId, noteId)).toBeNull();
	});

	it("s'exclure soi-même demande d'avoir été averti ; sinon rien ne change", () => {
		const { gateway, accounts, worldId, members, note, noteKind } = givenWorldWithMembers();
		const noteId = note('lea');
		const input = {
			kindId: noteKind(worldId),
			title: 'Séance 1',
			text: text(),
			visibility: { level: 'chosen_members' as const, memberIds: [members.sam] }
		};

		expect(
			gateway.saveNote(accounts.tom, worldId, noteId, asOpened(input, gateway.openNote(accounts.tom, worldId, noteId)))
		).toEqual({ problem: 'self-exclusion-unconfirmed' });
		expect(gateway.openNote(accounts.tom, worldId, noteId)).not.toBeNull();

		expect(
			gateway.saveNote(
				accounts.tom,
				worldId,
				noteId,
				asOpened({ ...input, confirmSelfExclusion: true }, gateway.openNote(accounts.tom, worldId, noteId))
			)
		).toHaveProperty('revisionId');
		expect(gateway.openNote(accounts.tom, worldId, noteId)).toBeNull();
		expect(gateway.openNote(accounts.sam, worldId, noteId)).not.toBeNull();
	});

	it('un enregistrement sans Visibilité garde celle de la Note', () => {
		const { gateway, accounts, worldId, note, noteKind } = givenWorldWithMembers();
		const noteId = note('lea', { visibility: { level: 'author_and_gm', memberIds: [] } });

		gateway.saveNote(
			accounts.lea,
			worldId,
			noteId,
			asOpened(
				{ kindId: noteKind(worldId), title: 'Séance 1', text: text('y') },
				gateway.openNote(accounts.lea, worldId, noteId)
			)
		);

		expect(gateway.openNote(accounts.tom, worldId, noteId)).toBeNull();
	});
});

describe('tests de fuite : page de Note, liste et compteurs', () => {
	/**
	 * Léa écrit une Note secrète pour Tom (« Membres choisis et le MJ ») ; Sam en est
	 * exclu. Le marqueur est dans le titre et le texte.
	 */
	function givenSecretForTom() {
		const world = givenWorldWithMembers();
		const marker = 'Secret-7Q2X';
		const theory = world.noteKind(world.worldId, 'Théorie');
		const session = world.noteKind(world.worldId, 'Séance');
		const secretId = world.note('lea', {
			title: `${marker} : le plan`,
			kindId: theory,
			text: text(`Le texte ${marker}.`),
			visibility: { level: 'chosen_members', memberIds: [world.members.tom] }
		});
		const publicId = world.note('sam', { title: 'Séance 1', kindId: session });
		return { ...world, marker, secretId, publicId, theory, session };
	}

	/** Tout ce que les écrans de Notes reçoivent pour ce Membre. */
	function everythingSeenBy(world: ReturnType<typeof givenSecretForTom>, who: 'lea' | 'tom' | 'sam' | 'camille') {
		const { gateway, accounts, worldId, secretId, theory } = world;
		const account = accounts[who];
		return {
			page: gateway.openNote(account, worldId, secretId),
			list: gateway.listNotes(account, worldId),
			filtered: gateway.listNotes(account, worldId, { kindId: theory }),
			counts: gateway.countNotes(account, worldId)
		};
	}

	it("l'exclu ne reçoit aucune trace du secret, et ni son compteur ni celui du Type ne le comptent", () => {
		const world = givenSecretForTom();
		const seen = everythingSeenBy(world, 'sam');

		expectNoLeak(seen, world.marker);
		expectNoLeak(seen, world.secretId);
		expect(seen.page).toBeNull();
		expect(seen.list?.map((n) => n.id)).toEqual([world.publicId]);
		expect(seen.filtered).toEqual([]);
		expect(seen.counts).toEqual({ total: 1, byKind: { [world.session]: 1 } });
	});

	const allowed = { tom: 'le Membre choisi', lea: "l'Auteure", camille: 'la MJ' } as const;
	for (const who of ['tom', 'lea', 'camille'] as const) {
		it(`${allowed[who]} voit la Note, dans la liste et le compteur`, () => {
			const world = givenSecretForTom();
			const seen = everythingSeenBy(world, who);

			expect(seen.page?.title).toBe(`${world.marker} : le plan`);
			expect(seen.page?.text.content?.[0].content?.[0].text).toBe(`Le texte ${world.marker}.`);
			expect(seen.list?.map((n) => n.id).sort()).toEqual([world.publicId, world.secretId].sort());
			expect(seen.filtered?.map((n) => n.id)).toEqual([world.secretId]);
			expect(seen.counts).toEqual({ total: 2, byKind: { [world.session]: 1, [world.theory]: 1 } });
		});
	}
});
