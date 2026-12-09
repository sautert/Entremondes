import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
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
 * Un Monde de Camille (MJ), où Léa et Tom sont entrés par l'Invitation. `entry` crée une
 * Fiche qui doit être acceptée et rend son identifiant.
 */
function worldWithMembers() {
	const bed = createTestBed();
	const { accounts, givenWorld, givenMember, noteKind } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Marches', 'Camille');
	const lea = givenMember(worldId, accounts.lea, 'Léa');
	const tom = givenMember(worldId, accounts.tom, 'Tom');
	const [personnage] = bed.gateway.openWorld(accounts.camille, worldId)!.kinds;

	function entry(account: 'camille' | 'lea' | 'tom', input: Partial<EntryInput> = {}) {
		const created = bed.gateway.createEntry(accounts[account], worldId, {
			name: 'Bren',
			kindId: personnage.id,
			aliases: [],
			text: text('Forgeron.'),
			...input
		});
		if ('problem' in created) throw new Error(`Fiche refusée : ${created.problem}`);
		return created.entryId;
	}

	return { ...bed, worldId, lea, tom, personnage, entry };
}

describe('retirer un Membre', () => {
	it('le Membre retiré perd le Monde dès sa requête suivante : introuvable, absent de ses Mondes', () => {
		const { gateway, accounts, worldId, lea } = worldWithMembers();

		expect(gateway.removeMember(accounts.camille, worldId, lea)).toEqual({ ok: true });

		expect(gateway.openWorld(accounts.lea, worldId)).toBeNull();
		expect(gateway.listMyWorlds(accounts.lea)).toEqual([]);
		expect(gateway.listMembers(accounts.lea, worldId)).toBeNull();
		expect(gateway.listMembers(accounts.camille, worldId)!.map((m) => m.name)).toEqual(['Camille', 'Tom']);
	});

	it('seul le MJ retire, et il ne peut pas se retirer lui-même ; rien ne change sinon', () => {
		const { gateway, accounts, worldId, tom } = worldWithMembers();
		const camille = gateway.listMembers(accounts.camille, worldId)!.find((m) => m.isMe)!.id;

		expect(gateway.removeMember(accounts.lea, worldId, tom)).toEqual({ problem: 'not-found' });
		expect(gateway.removeMember(accounts.camille, worldId, camille)).toEqual({
			problem: 'cannot-remove-game-master'
		});
		expect(gateway.removeMember(accounts.camille, worldId, 'membre-inconnu')).toEqual({ problem: 'not-found' });
		expect(gateway.listMembers(accounts.camille, worldId)).toHaveLength(3);
	});

	it('il ne peut plus rien enregistrer ni créer : introuvable, et rien ne change', () => {
		const { gateway, accounts, worldId, lea, personnage, entry } = worldWithMembers();
		const entryId = entry('lea');
		const opened = gateway.openEntry(accounts.lea, worldId, entryId)!;
		gateway.removeMember(accounts.camille, worldId, lea);

		const input = { name: 'Bren réécrit', kindId: personnage.id, aliases: [], text: opened.text };
		expect(gateway.saveEntry(accounts.lea, worldId, entryId, asOpened(input, opened))).toEqual({
			problem: 'not-found'
		});
		expect(gateway.createEntry(accounts.lea, worldId, input)).toEqual({ problem: 'not-found' });
		expect(gateway.listEntries(accounts.camille, worldId)!.map((e) => e.name)).toEqual(['Bren']);
	});

	it("l'Invitation lui montre la même chose qu'un lien invalide", () => {
		const { gateway, accounts, worldId, lea } = worldWithMembers();
		gateway.removeMember(accounts.camille, worldId, lea);
		const inviteToken = gateway.viewInvite(accounts.camille, worldId)!;

		expect(gateway.openInvite(accounts.lea, inviteToken)).toBeNull();
		expect(gateway.joinByInvite(accounts.lea, inviteToken, { memberName: 'Léa' })).toEqual({
			problem: 'invalid-invite'
		});
		expect(gateway.openWorld(accounts.lea, worldId)).toBeNull();
	});
});

describe('ce que laisse un Membre retiré', () => {
	it('ses Fiches restent, modifiables façon wiki ; son nom reste affiché « (retiré) »', () => {
		const { gateway, accounts, worldId, lea, entry, noteKind } = worldWithMembers();
		const entryId = entry('lea');
		gateway.removeMember(accounts.camille, worldId, lea);

		const opened = gateway.openEntry(accounts.tom, worldId, entryId)!;
		expect(opened.author).toEqual({ id: lea, name: 'Léa (retiré)', isGameMaster: false });
		const input = { name: 'Bren le Vieux', kindId: opened.kind.id, aliases: [], text: opened.text };
		expect(gateway.saveEntry(accounts.tom, worldId, entryId, asOpened(input, opened))).toMatchObject({ entryId });
		expect(gateway.listEntryHistory(accounts.tom, worldId, entryId)!.map((r) => r.savedBy.name)).toEqual([
			'Tom',
			'Léa (retiré)'
		]);
	});

	it('ses Fiches « l’Auteur et le MJ » gardent cette Visibilité : le MJ seul les voit, et peut les élargir', () => {
		const { gateway, accounts, worldId, lea, entry, noteKind } = worldWithMembers();
		const entryId = entry('lea', { visibility: { level: 'author_and_gm', memberIds: [] } });
		gateway.removeMember(accounts.camille, worldId, lea);

		expect(gateway.openEntry(accounts.tom, worldId, entryId)).toBeNull();
		const opened = gateway.openEntry(accounts.camille, worldId, entryId)!;
		expect(opened.visibility).toEqual({ level: 'author_and_gm', members: [] });
		expect(opened.author.name).toBe('Léa (retiré)');

		const input = {
			name: opened.name,
			kindId: opened.kind.id,
			aliases: [],
			text: opened.text,
			visibility: { level: 'world' as const, memberIds: [] }
		};
		expect(gateway.saveEntry(accounts.camille, worldId, entryId, asOpened(input, opened))).toMatchObject({ entryId });
		expect(gateway.openEntry(accounts.tom, worldId, entryId)?.author.name).toBe('Léa (retiré)');
	});

	it('cité dans des Membres choisis, il y reste affiché « (retiré) », sans effet', () => {
		const { gateway, accounts, worldId, lea, entry, noteKind } = worldWithMembers();
		const entryId = entry('tom', { visibility: { level: 'chosen_members', memberIds: [lea] } });
		gateway.removeMember(accounts.camille, worldId, lea);

		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toBeNull();
		expect(gateway.openEntry(accounts.tom, worldId, entryId)?.visibility).toEqual({
			level: 'chosen_members',
			members: [{ id: lea, name: 'Léa (retiré)' }]
		});
	});

	it('son Nom de Membre reste réservé : personne ne peut le prendre', () => {
		const { gateway, accounts, worldId, lea, givenMember } = worldWithMembers();
		gateway.removeMember(accounts.camille, worldId, lea);
		const inviteToken = gateway.viewInvite(accounts.camille, worldId)!;

		expect(gateway.joinByInvite(accounts.sam, inviteToken, { memberName: 'léa' })).toEqual({
			problem: 'member-name-taken'
		});
		givenMember(worldId, accounts.sam, 'Sam');
		expect(gateway.renameMember(accounts.sam, worldId, { memberName: 'Léa' })).toEqual({
			problem: 'member-name-taken'
		});
	});
});

describe('les Membres retirés', () => {
	it('le MJ seul les voit, à part de la liste des Membres', () => {
		const { gateway, accounts, worldId, lea } = worldWithMembers();
		gateway.removeMember(accounts.camille, worldId, lea);

		expect(gateway.listRemovedMembers(accounts.camille, worldId)).toEqual([
			{
				id: lea,
				name: 'Léa',
				accountName: 'Léa',
				accountImage: 'https://avatars.test/lea.png',
				isGameMaster: false,
				isMe: false
			}
		]);
		expect(gateway.listRemovedMembers(accounts.tom, worldId)).toBeNull();
		expect(gateway.listRemovedMembers(accounts.lea, worldId)).toBeNull();
	});

	it('réintégré, le Membre retrouve exactement ce qu’il voyait, sous le même Nom de Membre', () => {
		const { gateway, accounts, worldId, lea, tom, entry } = worldWithMembers();
		const secret = entry('lea', { name: 'Secret', visibility: { level: 'author_and_gm', memberIds: [] } });
		const shared = entry('tom', { name: 'Partagé', visibility: { level: 'chosen_members', memberIds: [lea] } });
		const before = gateway.listEntries(accounts.lea, worldId);
		gateway.removeMember(accounts.camille, worldId, lea);

		expect(gateway.reinstateMember(accounts.tom, worldId, lea)).toEqual({ problem: 'not-found' });
		expect(gateway.reinstateMember(accounts.camille, worldId, tom)).toEqual({ problem: 'not-found' });
		expect(gateway.reinstateMember(accounts.camille, worldId, lea)).toEqual({ ok: true });

		expect(gateway.listMyWorlds(accounts.lea).map((w) => w.id)).toEqual([worldId]);
		expect(gateway.listEntries(accounts.lea, worldId)).toEqual(before);
		expect(gateway.openEntry(accounts.lea, worldId, secret)?.author.name).toBe('Léa');
		expect(gateway.openEntry(accounts.lea, worldId, shared)).not.toBeNull();
		expect(gateway.listMembers(accounts.lea, worldId)!.find((m) => m.isMe)).toMatchObject({ id: lea, name: 'Léa' });
		expect(gateway.listRemovedMembers(accounts.camille, worldId)).toEqual([]);
	});
});

describe('restaurer une Version qui cite un Membre retiré', () => {
	it('la restaure telle quelle, lui compris, toujours sans effet pour lui', () => {
		const { gateway, accounts, worldId, lea, entry, noteKind } = worldWithMembers();
		const entryId = entry('tom', { visibility: { level: 'chosen_members', memberIds: [lea] } });
		const cited = gateway.openEntry(accounts.tom, worldId, entryId)!;
		const input = { name: 'Bren', kindId: cited.kind.id, aliases: [], text: cited.text };
		gateway.saveEntry(
			accounts.tom,
			worldId,
			entryId,
			asOpened({ ...input, visibility: { level: 'world' as const, memberIds: [] } }, cited)
		);
		gateway.removeMember(accounts.camille, worldId, lea);

		const current = gateway.openEntry(accounts.tom, worldId, entryId)!;
		const restored = gateway.restoreEntryRevision(accounts.tom, worldId, entryId, {
			revisionId: cited.revisionId,
			baseRevisionId: current.revisionId
		});

		expect(restored).toMatchObject({ entryId });
		expect(gateway.openEntry(accounts.tom, worldId, entryId)?.visibility).toEqual({
			level: 'chosen_members',
			members: [{ id: lea, name: 'Léa (retiré)' }]
		});
		expect(gateway.openEntry(accounts.lea, worldId, entryId)).toBeNull();
	});
});

describe('tests de fuite : le Membre retiré', () => {
	it('ne reçoit plus rien de ce qu’il voyait, sur aucun chemin de lecture', async () => {
		const { gateway, accounts, worldId, lea, entry, noteKind } = worldWithMembers();
		const bren = entry('lea', { name: 'FUITE-FICHE', aliases: ['FUITE-ALIAS'] });
		const alia = entry('tom', { name: 'Alia', visibility: { level: 'chosen_members', memberIds: [lea] } });
		const png = new Uint8Array(
			await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a05a2c' } })
				.png()
				.toBuffer()
		);
		const illustrated = await gateway.setIllustration(accounts.lea, worldId, bren, png);
		if ('problem' in illustrated) throw new Error(illustrated.problem);
		const address = gateway.openEntry(accounts.lea, worldId, bren)!.illustration!;
		const created = gateway.createNote(accounts.lea, worldId, {
			kindId: noteKind(worldId),
			title: 'FUITE-NOTE',
			text: text('FUITE-TEXTE')
		});
		if ('problem' in created) throw new Error(created.problem);
		const relation = gateway.createRelation(accounts.tom, worldId, {
			fromEntryId: bren,
			toEntryId: alia,
			label: 'FUITE-RELATION'
		});
		if ('problem' in relation) throw new Error(relation.problem);
		const noteRevision = gateway.openNote(accounts.lea, worldId, created.noteId)!.revisionId;
		gateway.removeMember(accounts.camille, worldId, lea);

		const reads = {
			world: gateway.openWorld(accounts.lea, worldId),
			worlds: gateway.listMyWorlds(accounts.lea),
			members: gateway.listMembers(accounts.lea, worldId),
			removedMembers: gateway.listRemovedMembers(accounts.lea, worldId),
			invite: gateway.viewInvite(accounts.lea, worldId),
			entries: gateway.listEntries(accounts.lea, worldId),
			entryCounts: gateway.countEntries(accounts.lea, worldId),
			entry: gateway.openEntry(accounts.lea, worldId, bren),
			chosenEntry: gateway.openEntry(accounts.lea, worldId, alia),
			entryHistory: gateway.listEntryHistory(accounts.lea, worldId, bren),
			entryRevision: gateway.openEntryRevision(accounts.lea, worldId, bren, illustrated.revisionId),
			illustration: gateway.openIllustration(accounts.lea, worldId, bren, address),
			revisionIllustration: gateway.openRevisionIllustration(accounts.lea, worldId, bren, illustrated.revisionId),
			notes: gateway.listNotes(accounts.lea, worldId),
			noteCounts: gateway.countNotes(accounts.lea, worldId),
			note: gateway.openNote(accounts.lea, worldId, created.noteId),
			noteHistory: gateway.listNoteHistory(accounts.lea, worldId, created.noteId),
			noteRevision: gateway.openNoteRevision(accounts.lea, worldId, created.noteId, noteRevision),
			relation: gateway.openRelation(accounts.lea, worldId, relation.relationId),
			relationHistory: gateway.listRelationHistory(accounts.lea, worldId, relation.relationId),
			search: gateway.search(accounts.lea, worldId, 'FUITE'),
			mentions: gateway.suggestMentions(accounts.lea, worldId, 'FUITE'),
			trash: gateway.listTrash(accounts.lea, worldId)
		};

		for (const [read, result] of Object.entries(reads)) {
			expect(result, read).toEqual(read === 'worlds' ? [] : null);
		}
		expectNoLeak(reads, 'FUITE');
		// Ce que Tom voit toujours, lui, n'a pas bougé.
		expect(gateway.search(accounts.tom, worldId, 'FUITE')?.hits).not.toHaveLength(0);
		expect(gateway.openEntry(accounts.tom, worldId, alia)?.relations).toHaveLength(1);
	});
});

describe('la Couleur du Monde', () => {
	it('est celle par défaut tant que le Membre n’en a pas choisi', () => {
		const { gateway, accounts, worldId } = worldWithMembers();

		expect(gateway.openWorld(accounts.lea, worldId)?.color).toBe('violet');
	});

	it('chaque Membre choisit la sienne, sans changer celle des autres', () => {
		const { gateway, accounts, worldId } = worldWithMembers();

		expect(gateway.chooseWorldColor(accounts.lea, worldId, 'sarcelle')).toEqual({ ok: true });

		expect(gateway.openWorld(accounts.lea, worldId)?.color).toBe('sarcelle');
		expect(gateway.openWorld(accounts.tom, worldId)?.color).toBe('violet');
		expect(gateway.openWorld(accounts.camille, worldId)?.color).toBe('violet');
	});

	it('suit le Monde dans la liste des Mondes de la personne', () => {
		const { gateway, accounts, worldId, givenWorld } = worldWithMembers();
		const otherWorldId = givenWorld(accounts.lea, 'Autre Monde', 'Léa');
		gateway.chooseWorldColor(accounts.lea, otherWorldId, 'ambre');

		expect(gateway.listMyWorlds(accounts.lea).map(({ id, color }) => ({ id, color }))).toEqual([
			{ id: otherWorldId, color: 'ambre' },
			{ id: worldId, color: 'violet' }
		]);
	});

	it('se choisit seulement dans la palette', () => {
		const { gateway, accounts, worldId } = worldWithMembers();

		expect(gateway.chooseWorldColor(accounts.lea, worldId, '#00ff00')).toEqual({ problem: 'unknown-color' });
		expect(gateway.openWorld(accounts.lea, worldId)?.color).toBe('violet');
	});

	it('un Membre retiré, ou une personne hors du Monde, ne peut pas la choisir', () => {
		const { gateway, accounts, worldId, lea } = worldWithMembers();
		gateway.removeMember(accounts.camille, worldId, lea);

		expect(gateway.chooseWorldColor(accounts.lea, worldId, 'vert')).toEqual({ problem: 'not-found' });
		expect(gateway.chooseWorldColor(accounts.sam, worldId, 'vert')).toEqual({ problem: 'not-found' });
	});
});
