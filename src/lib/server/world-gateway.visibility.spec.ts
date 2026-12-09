import { describe, expect, it } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { asOpened, createTestBed } from './testing/test-bed.ts';
import type { EntryInput } from './world-gateway.ts';

/** Un texte d'un paragraphe par ligne. */
function text(...paragraphs: string[]) {
	return {
		type: 'doc',
		content: paragraphs.map((p) => ({ type: 'paragraph', content: [{ type: 'text', text: p }] }))
	};
}

/**
 * Un Monde dont Camille est la MJ, avec Léa, Tom et Sam pour Membres.
 * `entry` crée une Fiche qui doit être acceptée et rend son identifiant.
 */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		camille: gateway.listMembers(accounts.camille, worldId)![0].id,
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;

	function entry(account: keyof typeof accounts, input: Partial<EntryInput> = {}) {
		const created = bed.gateway.createEntry(accounts[account], worldId, {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: text(),
			...input
		});
		if ('problem' in created) throw new Error(`Fiche refusée : ${created.problem}`);
		return created.entryId;
	}

	return { ...bed, worldId, members, personnage, lieu, entry };
}

describe('la Visibilité « l’Auteur et le MJ »', () => {
	it("seuls l'Auteur et le MJ ouvrent la Fiche ; pour les autres, elle est introuvable comme une adresse inexistante", () => {
		const { gateway, accounts, worldId, entry } = givenWorldWithMembers();
		const entryId = entry('lea', { name: 'Secret-7Q2X', visibility: { level: 'author_and_gm', memberIds: [] } });

		expect(gateway.openEntry(accounts.lea, worldId, entryId)?.name).toBe('Secret-7Q2X');
		expect(gateway.openEntry(accounts.camille, worldId, entryId)?.name).toBe('Secret-7Q2X');
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toEqual(
			gateway.openEntry(accounts.tom, worldId, 'fiche-qui-n-existe-pas')
		);
	});
});

describe('la Visibilité « Membres choisis et le MJ »', () => {
	it("l'Auteur, les Membres choisis et le MJ ouvrent la Fiche ; les autres non", () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const entryId = entry('lea', { visibility: { level: 'chosen_members', memberIds: [members.tom] } });

		for (const who of ['lea', 'tom', 'camille'] as const) {
			expect(gateway.openEntry(accounts[who], worldId, entryId), who).not.toBeNull();
		}
		expect(gateway.openEntry(accounts.sam, worldId, entryId)).toBeNull();
	});
});

describe('la Visibilité par défaut', () => {
	it('une Fiche créée sans Visibilité est visible de tout le Monde', () => {
		const { gateway, accounts, worldId, entry } = givenWorldWithMembers();
		const entryId = entry('lea');

		for (const who of ['lea', 'tom', 'sam', 'camille'] as const) {
			expect(gateway.openEntry(accounts[who], worldId, entryId), who).not.toBeNull();
		}
	});
});

describe('écrire sur une Fiche invisible', () => {
	it("reçoit la même réponse « introuvable » qu'une Fiche inexistante, et ne change rien", () => {
		const { gateway, accounts, worldId, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea', { name: 'Secret-7Q2X', visibility: { level: 'author_and_gm', memberIds: [] } });
		const before = gateway.openEntry(accounts.lea, worldId, entryId);
		const input = {
			name: 'Écrasé',
			kindId: personnage.id,
			aliases: [],
			text: text('x'),
			visibility: { level: 'world' as const, memberIds: [] }
		};

		const onInvisible = gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened(input, gateway.openEntry(accounts.tom, worldId, entryId))
		);
		const onMissing = gateway.saveEntry(
			accounts.tom,
			worldId,
			'fiche-qui-n-existe-pas',
			asOpened(input, gateway.openEntry(accounts.tom, worldId, 'fiche-qui-n-existe-pas'))
		);

		expect(onInvisible).toEqual({ problem: 'not-found' });
		expect(onInvisible).toEqual(onMissing);
		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toEqual(before);
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
	});
});

describe('changer la Visibilité', () => {
	it("tout Membre qui voit la Fiche en change la Visibilité, sans pouvoir en exclure l'Auteur", () => {
		const { gateway, accounts, worldId, members, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea');
		const input = { name: 'Bren', kindId: personnage.id, aliases: [], text: text() };

		const saved = gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened(
				{
					...input,
					visibility: { level: 'chosen_members', memberIds: [members.tom] }
				},
				gateway.openEntry(accounts.tom, worldId, entryId)
			)
		);

		expect(saved).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.lea, worldId, entryId), "l'Auteure").not.toBeNull();
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).not.toBeNull();
		expect(gateway.openEntry(accounts.sam, worldId, entryId)).toBeNull();
	});

	it("« l'Auteur et le MJ » choisi par un autre Membre désigne l'Auteur, pas lui", () => {
		const { gateway, accounts, worldId, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea');

		gateway.saveEntry(
			accounts.camille,
			worldId,
			entryId,
			asOpened(
				{
					name: 'Bren',
					kindId: personnage.id,
					aliases: [],
					text: text(),
					visibility: { level: 'author_and_gm', memberIds: [] }
				},
				gateway.openEntry(accounts.camille, worldId, entryId)
			)
		);

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).not.toBeNull();
		expect(gateway.openEntry(accounts.camille, worldId, entryId)).not.toBeNull();
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
	});

	it("s'exclure soi-même demande d'avoir été averti ; sinon rien ne change", () => {
		const { gateway, accounts, worldId, members, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea');
		const input = {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: text(),
			visibility: { level: 'chosen_members' as const, memberIds: [members.sam] }
		};

		expect(
			gateway.saveEntry(
				accounts.tom,
				worldId,
				entryId,
				asOpened(input, gateway.openEntry(accounts.tom, worldId, entryId))
			)
		).toEqual({
			problem: 'self-exclusion-unconfirmed'
		});
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).not.toBeNull();

		const confirmed = gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened({ ...input, confirmSelfExclusion: true }, gateway.openEntry(accounts.tom, worldId, entryId))
		);
		expect(confirmed).toHaveProperty('revisionId');
		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
		expect(gateway.openEntry(accounts.sam, worldId, entryId)).not.toBeNull();
	});

	it("l'Auteur et le MJ ne s'excluent jamais : aucun avertissement pour eux", () => {
		const { gateway, accounts, worldId, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea');
		const input = {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: text(),
			visibility: { level: 'author_and_gm' as const, memberIds: [] }
		};

		expect(
			gateway.saveEntry(
				accounts.lea,
				worldId,
				entryId,
				asOpened(input, gateway.openEntry(accounts.lea, worldId, entryId))
			)
		).toHaveProperty('revisionId');
		expect(
			gateway.saveEntry(
				accounts.camille,
				worldId,
				entryId,
				asOpened(input, gateway.openEntry(accounts.camille, worldId, entryId))
			)
		).toHaveProperty('revisionId');
	});

	it('un enregistrement sans Visibilité garde celle de la Fiche', () => {
		const { gateway, accounts, worldId, personnage, entry } = givenWorldWithMembers();
		const entryId = entry('lea', { visibility: { level: 'author_and_gm', memberIds: [] } });

		gateway.saveEntry(
			accounts.lea,
			worldId,
			entryId,
			asOpened(
				{ name: 'Bren', kindId: personnage.id, aliases: [], text: text('y') },
				gateway.openEntry(accounts.lea, worldId, entryId)
			)
		);

		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
	});

	it('refuse un niveau inconnu', () => {
		const { gateway, accounts, worldId, personnage } = givenWorldWithMembers();

		expect(
			gateway.createEntry(accounts.lea, worldId, {
				name: 'Bren',
				kindId: personnage.id,
				aliases: [],
				text: text(),
				visibility: { level: 'personne' as never, memberIds: [] }
			})
		).toEqual({ problem: 'invalid-visibility' });
	});
});

describe('ce que la Fiche ouverte dit de sa Visibilité', () => {
	it("donne l'Auteur et les Membres choisis, par leur Nom de Membre", () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const entryId = entry('lea', { visibility: { level: 'chosen_members', memberIds: [members.tom, members.lea] } });

		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toMatchObject({
			author: { id: members.lea, name: 'Léa', isGameMaster: false },
			visibility: { level: 'chosen_members', members: [{ id: members.tom, name: 'Tom' }] }
		});
	});

	it("dit si l'Auteur est le MJ", () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const entryId = entry('camille');

		expect(gateway.openEntry(accounts.lea, worldId, entryId)?.author).toEqual({
			id: members.camille,
			name: 'Camille',
			isGameMaster: true
		});
	});

	it('« tout le Monde » ne cite aucun Membre', () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const entryId = entry('tom');

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toMatchObject({
			author: { id: members.tom, name: 'Tom', isGameMaster: false },
			visibility: { level: 'world', members: [] }
		});
	});
});

describe('tests de fuite : page de Fiche, liste et compteurs', () => {
	/**
	 * Léa écrit une Fiche secrète pour Tom (« Membres choisis et le MJ ») ; Sam en est
	 * exclu. Le marqueur est dans le nom, un Alias et le texte.
	 */
	function givenSecretForTom() {
		const world = givenWorldWithMembers();
		const marker = 'Secret-7Q2X';
		const secretId = world.entry('lea', {
			name: `${marker} la Reine`,
			kindId: world.lieu.id,
			aliases: [`${marker}-alias`],
			text: text(`Le texte ${marker}.`),
			visibility: { level: 'chosen_members', memberIds: [world.members.tom] }
		});
		const publicId = world.entry('sam', { name: 'Bren', kindId: world.personnage.id });
		return { ...world, marker, secretId, publicId };
	}

	/** Tout ce que les écrans de Fiches reçoivent pour ce Membre. */
	function everythingSeenBy(world: ReturnType<typeof givenSecretForTom>, who: 'lea' | 'tom' | 'sam' | 'camille') {
		const { gateway, accounts, worldId, secretId, lieu } = world;
		const account = accounts[who];
		return {
			page: gateway.openEntry(account, worldId, secretId),
			list: gateway.listEntries(account, worldId),
			listOfKind: gateway.listEntries(account, worldId, { kindId: lieu.id }),
			counts: gateway.countEntries(account, worldId),
			recent: gateway.findEntries(account, worldId, [secretId, world.publicId])
		};
	}

	it("l'exclu ne reçoit aucune trace du secret, et ses compteurs ne le comptent pas", () => {
		const world = givenSecretForTom();
		const seen = everythingSeenBy(world, 'sam');

		expectNoLeak(seen, world.marker);
		expectNoLeak(seen, world.secretId);
		expect(seen.page).toBeNull();
		expect(seen.list?.map((e) => e.id)).toEqual([world.publicId]);
		expect(seen.listOfKind).toEqual([]);
		expect(seen.counts).toEqual({ total: 1, byKind: { [world.personnage.id]: 1 } });
		expect(seen.recent?.map((e) => e.id)).toEqual([world.publicId]);
	});

	const allowed = { tom: 'le Membre choisi', lea: "l'Auteure", camille: 'la MJ' } as const;
	for (const who of ['tom', 'lea', 'camille'] as const) {
		it(`${allowed[who]} voit la Fiche, dans la liste et les compteurs`, () => {
			const world = givenSecretForTom();
			const seen = everythingSeenBy(world, who);

			expect(seen.page?.text.content?.[0].content?.[0].text).toBe(`Le texte ${world.marker}.`);
			expect(seen.page?.aliases).toEqual([`${world.marker}-alias`]);
			expect(seen.list?.map((e) => e.id)).toEqual([world.publicId, world.secretId]);
			expect(seen.listOfKind?.map((e) => e.id)).toEqual([world.secretId]);
			expect(seen.counts).toEqual({
				total: 2,
				byKind: { [world.personnage.id]: 1, [world.lieu.id]: 1 }
			});
			expect(seen.recent?.map((e) => e.id)).toEqual([world.secretId, world.publicId]);
		});
	}

	it("ne compte rien pour qui n'est pas Membre du Monde", () => {
		const { gateway, worldId } = givenWorldWithMembers();
		expect(gateway.countEntries({ id: 'compte-inconnu' }, worldId)).toBeNull();
	});
});

describe('les Fiches vues récemment, relues par leurs identifiants', () => {
	it("dans l'ordre demandé, avec leur nom et leur Type actuels ; sans les inexistantes, celles d'un autre Monde ni celles de la Corbeille", () => {
		const { gateway, accounts, givenWorld, worldId, entry, lieu } = givenWorldWithMembers();
		const bren = entry('lea', { name: 'Bren' });
		const alia = entry('tom', { name: 'Alia', kindId: lieu.id });
		const jetee = entry('sam', { name: 'Jetée' });
		expect(gateway.deleteEntry(accounts.sam, worldId, jetee)).toEqual({ ok: true });
		const elsewhereWorld = givenWorld(accounts.lea, 'Ailleurs', 'Léa');
		const elsewhere = gateway.createEntry(accounts.lea, elsewhereWorld, {
			name: 'Ailleurs',
			kindId: gateway.openWorld(accounts.lea, elsewhereWorld)!.kinds[0].id,
			aliases: [],
			text: text()
		});
		if ('problem' in elsewhere) throw new Error(elsewhere.problem);

		const found = gateway.findEntries(accounts.lea, worldId, [
			alia,
			'fiche-qui-n-existe-pas',
			jetee,
			elsewhere.entryId,
			bren,
			alia
		]);

		expect(found).toEqual([
			{ id: alia, name: 'Alia', kind: { id: lieu.id, name: 'Lieu' } },
			{ id: bren, name: 'Bren', kind: expect.objectContaining({ name: 'Personnage' }) }
		]);
	});

	it("rien pour qui n'est pas Membre du Monde, ni pour un Membre retiré", () => {
		const { gateway, accounts, worldId, members, entry } = givenWorldWithMembers();
		const bren = entry('camille');
		expect(gateway.removeMember(accounts.camille, worldId, members.sam)).toEqual({ ok: true });

		expect(gateway.findEntries({ id: 'compte-inconnu' }, worldId, [bren])).toBeNull();
		expect(gateway.findEntries(accounts.sam, worldId, [bren])).toBeNull();
	});
});

describe('une Fiche homonyme', () => {
	it("se crée sans aucun signal quand une Fiche du même nom m'est invisible", () => {
		const { gateway, accounts, worldId, personnage, entry } = givenWorldWithMembers();
		const hiddenId = entry('lea', { name: 'Bren', visibility: { level: 'author_and_gm', memberIds: [] } });
		const input = { name: 'Bren', kindId: personnage.id, aliases: [], text: text() };

		const mine = gateway.createEntry(accounts.tom, worldId, input);
		const control = gateway.createEntry(accounts.tom, worldId, { ...input, name: 'Personne-d-autre' });

		expect(Object.keys(mine).sort()).toEqual(Object.keys(control).sort());
		if ('problem' in mine) throw new Error(mine.problem);
		expectNoLeak(mine, hiddenId);
		expect(
			gateway
				.listEntries(accounts.tom, worldId)
				?.filter((e) => e.name === 'Bren')
				.map((e) => e.id)
		).toEqual([mine.entryId]);
		expect(gateway.listEntries(accounts.camille, worldId)?.filter((e) => e.name === 'Bren')).toHaveLength(2);
	});
});
