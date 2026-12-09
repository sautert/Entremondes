import sharp from 'sharp';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expectNoLeak } from './testing/leak.ts';
import { createTestBed } from './testing/test-bed.ts';
import type { Account, EntryInput } from './world-gateway.ts';
import type { Visibility } from '../visibility.ts';

// La suppression et la Corbeille : tout Membre supprime ce qu'il voit, en douceur ; pour
// qui n'est pas MJ, un élément supprimé ne laisse aucune trace. Le MJ le retrouve dans la
// Corbeille et le restaure intact.

type Block = { type: string; attrs?: Record<string, unknown>; content?: unknown[] };

function p(...content: unknown[]): Block {
	return { type: 'paragraph', content };
}

function t(text: string) {
	return { type: 'text', text };
}

/** Une Mention écrite dans l'éditeur : l'identifiant de la Fiche et son nom. */
function mention(id: string, label: string) {
	return { type: 'mention', attrs: { id, label } };
}

/** Une petite image PNG, comme un Membre en enverrait une. */
async function tinyPng() {
	return new Uint8Array(
		await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a05a2c' } })
			.png()
			.toBuffer()
	);
}

function doc(...blocks: Block[]) {
	return { type: 'doc', content: blocks };
}

/** Un Monde dont Camille est la MJ, avec Léa, Tom et Sam. */
function givenWorldWithMembers() {
	const bed = createTestBed();
	const { gateway, accounts, givenWorld, givenMember, noteKind } = bed;
	const worldId = givenWorld(accounts.camille, 'Les Terres Brisées', 'Camille');
	const members = {
		lea: givenMember(worldId, accounts.lea, 'Léa'),
		tom: givenMember(worldId, accounts.tom, 'Tom'),
		sam: givenMember(worldId, accounts.sam, 'Sam')
	};
	const [personnage, lieu] = gateway.openWorld(accounts.camille, worldId)!.kinds;

	/** Crée une Fiche qui doit être acceptée ; rend son identifiant. */
	function givenEntry(account: Account, name: string, input: Partial<EntryInput> = {}) {
		const created = gateway.createEntry(account, worldId, {
			name,
			kindId: personnage.id,
			aliases: [],
			text: doc(p(t('Forgeron du village.'))),
			...input
		});
		if ('problem' in created) throw new Error(created.problem);
		return created.entryId;
	}

	/** Écrit une Note qui doit être acceptée ; rend son identifiant. */
	function givenNote(account: Account, title: string, text: unknown = doc(p(t('Compte rendu.')))) {
		const created = gateway.createNote(account, worldId, { kindId: noteKind(worldId), title, text });
		if ('problem' in created) throw new Error(created.problem);
		return created.noteId;
	}

	/** Relie deux Fiches ; rend l'identifiant de la Relation. */
	function givenRelation(account: Account, fromEntryId: string, toEntryId: string, label: string) {
		const created = gateway.createRelation(account, worldId, { fromEntryId, toEntryId, label });
		if ('problem' in created) throw new Error(created.problem);
		return created.relationId;
	}

	/** Change la Visibilité de la Fiche telle que le Membre l'ouvre ; doit être accepté. */
	function saveVisibility(account: Account, entryId: string, visibility: Visibility) {
		const opened = gateway.openEntry(account, worldId, entryId)!;
		const saved = gateway.saveEntry(account, worldId, entryId, {
			name: opened.name,
			kindId: opened.kind.id,
			aliases: opened.aliases,
			text: opened.text,
			visibility,
			baseRevisionId: opened.revisionId
		});
		if (!('revisionId' in saved)) throw new Error(JSON.stringify(saved));
	}

	return {
		...bed,
		worldId,
		members,
		kinds: { personnage, lieu },
		givenEntry,
		givenNote,
		givenRelation,
		saveVisibility
	};
}

afterEach(() => {
	vi.useRealTimers();
});

describe('supprimer une Fiche', () => {
	it('la rend introuvable pour tous, MJ compris, hors de la Corbeille', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');

		expect(gateway.deleteEntry(accounts.tom, worldId, bren)).toEqual({ ok: true });

		for (const account of [accounts.lea, accounts.tom, accounts.sam, accounts.camille]) {
			expect(gateway.openEntry(account, worldId, bren)).toBeNull();
		}
		expect(gateway.deleteEntry(accounts.lea, worldId, bren)).toEqual({ problem: 'not-found' });
	});

	it('ne laisse aucune trace : listes, compteurs, recherche, suggestions `@`, Mentions, Relations, historique', async () => {
		const { gateway, accounts, worldId, kinds, givenEntry, givenNote, givenRelation } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren Zorvex', {
			aliases: ['Forge Zorvex'],
			text: doc(p(t('Texte zorvex.')))
		});
		const alia = givenEntry(accounts.lea, 'Alia');
		givenRelation(accounts.lea, alia, bren, 'sœur de');
		const noteId = givenNote(accounts.lea, 'Séance 1', doc(p(t('On croise '), mention(bren, 'Bren Zorvex'), t('.'))));
		await gateway.setIllustration(accounts.lea, worldId, bren, await tinyPng());
		const illustration = gateway.openEntry(accounts.lea, worldId, bren)!.illustration!;

		gateway.deleteEntry(accounts.tom, worldId, bren);

		for (const account of [accounts.lea, accounts.tom, accounts.camille]) {
			const seen = {
				list: gateway.listEntries(account, worldId),
				ofKind: gateway.listEntries(account, worldId, { kindId: kinds.personnage.id }),
				counts: gateway.countEntries(account, worldId),
				search: gateway.search(account, worldId, 'zorvex'),
				suggestions: gateway.suggestMentions(account, worldId, 'zorvex'),
				alia: gateway.openEntry(account, worldId, alia),
				note: gateway.openNote(account, worldId, noteId),
				history: gateway.listEntryHistory(account, worldId, bren)
			};
			expect(seen.list?.map((e) => e.name)).toEqual(['Alia']);
			expect(seen.counts).toEqual({ total: 1, byKind: { [kinds.personnage.id]: 1 } });
			expect(seen.search?.hits.map((hit) => hit.type)).toEqual(['note']);
			expect(seen.suggestions).toEqual([]);
			expect(seen.alia?.relations).toEqual([]);
			expect(seen.history).toBeNull();
			expect(seen.note?.text.content?.[0].content?.[1]).toEqual({
				type: 'mention',
				attrs: { id: null, label: 'Bren Zorvex' }
			});
			expect(gateway.openIllustration(account, worldId, bren, illustration)).toBeNull();
			expectNoLeak(seen, bren);
		}
	});

	it("une Fiche que le Membre ne voit pas, ou d'un Monde dont il n'est pas Membre, est introuvable et reste là", () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const secret = givenEntry(accounts.lea, 'Secret', { visibility: { level: 'author_and_gm', memberIds: [] } });

		expect(gateway.deleteEntry(accounts.tom, worldId, secret)).toEqual({ problem: 'not-found' });
		expect(gateway.deleteEntry({ id: 'compte-inconnu' }, worldId, secret)).toEqual({ problem: 'not-found' });
		expect(gateway.openEntry(accounts.lea, worldId, secret)?.name).toBe('Secret');
	});
});

describe('supprimer une Note', () => {
	it('la rend introuvable et sans trace : liste, compteur, recherche, « Notes qui la mentionnent », historique', () => {
		const { gateway, accounts, worldId, givenEntry, givenNote } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const noteId = givenNote(
			accounts.lea,
			'Séance zorvex',
			doc(p(t('On croise '), mention(bren, 'Bren'), t(' texte zorvex.')))
		);
		givenNote(accounts.lea, 'Séance 2');

		expect(gateway.deleteNote(accounts.tom, worldId, noteId)).toEqual({ ok: true });

		for (const account of [accounts.lea, accounts.tom, accounts.camille]) {
			const seen = {
				note: gateway.openNote(account, worldId, noteId),
				list: gateway.listNotes(account, worldId),
				counts: gateway.countNotes(account, worldId),
				search: gateway.search(account, worldId, 'zorvex'),
				bren: gateway.openEntry(account, worldId, bren),
				history: gateway.listNoteHistory(account, worldId, noteId)
			};
			expect(seen.note).toBeNull();
			expect(seen.list?.map((n) => n.title)).toEqual(['Séance 2']);
			expect(seen.counts?.total).toBe(1);
			expect(Object.values(seen.counts?.byKind ?? {})).toEqual([1]);
			expect(seen.search).toEqual({ total: 0, hits: [] });
			expect(seen.bren?.mentionedIn).toEqual([]);
			expect(seen.history).toBeNull();
			expectNoLeak(seen, noteId);
		}
		expect(gateway.deleteNote(accounts.lea, worldId, noteId)).toEqual({ problem: 'not-found' });
	});

	it('une Note que le Membre ne voit pas est introuvable et reste là', () => {
		const { gateway, accounts, worldId, givenNote } = givenWorldWithMembers();
		const noteId = givenNote(accounts.lea, 'Secrète');
		gateway.saveNote(accounts.lea, worldId, noteId, {
			title: 'Secrète',
			kindId: gateway.openNote(accounts.lea, worldId, noteId)!.kind.id,
			text: doc(p(t('Compte rendu.'))),
			visibility: { level: 'author_and_gm', memberIds: [] },
			baseRevisionId: gateway.openNote(accounts.lea, worldId, noteId)!.revisionId
		});

		expect(gateway.deleteNote(accounts.tom, worldId, noteId)).toEqual({ problem: 'not-found' });
		expect(gateway.openNote(accounts.lea, worldId, noteId)?.title).toBe('Secrète');
	});
});

describe('« Supprimé · Annuler »', () => {
	it('celui qui a supprimé se rattrape pendant quelques secondes : l’élément revient intact', () => {
		const { gateway, accounts, worldId, givenEntry, givenNote, givenRelation } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const alia = givenEntry(accounts.lea, 'Alia');
		const relationId = givenRelation(accounts.lea, alia, bren, 'sœur de');
		const noteId = givenNote(accounts.lea, 'Séance 1');
		vi.useFakeTimers({ toFake: ['Date'] });

		gateway.deleteEntry(accounts.tom, worldId, bren);
		gateway.deleteNote(accounts.tom, worldId, noteId);
		vi.advanceTimersByTime(5_000);

		expect(gateway.undoDeletion(accounts.tom, worldId, { sort: 'entry', id: bren })).toEqual({ ok: true });
		expect(gateway.undoDeletion(accounts.tom, worldId, { sort: 'note', id: noteId })).toEqual({ ok: true });
		expect(gateway.openEntry(accounts.lea, worldId, bren)?.relations.map((r) => r.id)).toEqual([relationId]);
		expect(gateway.openNote(accounts.lea, worldId, noteId)?.title).toBe('Séance 1');

		gateway.deleteRelation(accounts.tom, worldId, relationId);
		expect(gateway.undoDeletion(accounts.tom, worldId, { sort: 'relation', id: relationId })).toEqual({ ok: true });
		expect(gateway.openRelation(accounts.lea, worldId, relationId)?.label).toBe('sœur de');
	});

	it('passé le délai, seul le MJ restaure ; un autre Membre ne peut pas annuler', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		vi.useFakeTimers({ toFake: ['Date'] });

		gateway.deleteEntry(accounts.tom, worldId, bren);
		expect(gateway.undoDeletion(accounts.lea, worldId, { sort: 'entry', id: bren })).toEqual({ problem: 'not-found' });
		vi.advanceTimersByTime(60_000);

		expect(gateway.undoDeletion(accounts.tom, worldId, { sort: 'entry', id: bren })).toEqual({ problem: 'too-late' });
		expect(gateway.openEntry(accounts.tom, worldId, bren)).toBeNull();
	});
});

describe('la Corbeille du MJ', () => {
	it('liste les Fiches, Notes et Relations supprimées (sorte, Type, qui, quand), la plus récente d’abord, filtrable par sorte', () => {
		const { gateway, accounts, worldId, members, kinds, givenEntry, givenNote, givenRelation, noteKind } =
			givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren', { kindId: kinds.lieu.id });
		const alia = givenEntry(accounts.lea, 'Alia');
		const cael = givenEntry(accounts.lea, 'Cael');
		const relationId = givenRelation(accounts.lea, alia, cael, 'sœur de');
		givenRelation(accounts.lea, alia, bren, 'vit à');
		const noteId = givenNote(accounts.lea, 'Séance 1');
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date('2026-12-01T10:00:00Z'));
		gateway.deleteRelation(accounts.sam, worldId, relationId);
		vi.setSystemTime(new Date('2026-12-01T11:00:00Z'));
		gateway.deleteNote(accounts.lea, worldId, noteId);
		vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
		gateway.deleteEntry(accounts.tom, worldId, bren);

		expect(gateway.listTrash(accounts.camille, worldId)).toEqual([
			{
				sort: 'entry',
				id: bren,
				name: 'Bren',
				kind: kinds.lieu,
				deletedBy: { id: members.tom, name: 'Tom' },
				deletedAt: new Date('2026-12-01T12:00:00Z')
			},
			{
				sort: 'note',
				id: noteId,
				title: 'Séance 1',
				kind: { id: noteKind(worldId), name: 'Autre' },
				deletedBy: { id: members.lea, name: 'Léa' },
				deletedAt: new Date('2026-12-01T11:00:00Z')
			},
			{
				sort: 'relation',
				id: relationId,
				from: { id: alia, name: 'Alia', kind: kinds.personnage },
				to: { id: cael, name: 'Cael', kind: kinds.personnage },
				label: 'sœur de',
				inverseLabel: null,
				author: { id: members.lea, name: 'Léa', isGameMaster: false },
				visibility: { level: 'world', members: [] },
				waitingFor: [],
				deletedBy: { id: members.sam, name: 'Sam' },
				deletedAt: new Date('2026-12-01T10:00:00Z')
			}
		]);
		expect(gateway.listTrash(accounts.camille, worldId, { sort: 'note' })?.map((i) => i.id)).toEqual([noteId]);
	});

	it('est réservée au MJ : introuvable pour tout autre Membre, même celui qui a supprimé', () => {
		const { gateway, accounts, worldId, givenEntry } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		gateway.deleteEntry(accounts.tom, worldId, bren);

		for (const account of [accounts.lea, accounts.tom, { id: 'compte-inconnu' }]) {
			expect(gateway.listTrash(account, worldId)).toBeNull();
			expect(gateway.openTrashedEntry(account, worldId, bren)).toBeNull();
			expect(gateway.restoreFromTrash(account, worldId, { sort: 'entry', id: bren })).toEqual({ problem: 'not-found' });
		}
		expect(gateway.openEntry(accounts.lea, worldId, bren)).toBeNull();
	});
});

describe('restaurer depuis la Corbeille', () => {
	it('le MJ consulte une Fiche en lecture seule, puis la restaure intacte : même adresse, même Visibilité, historique complet', () => {
		const { gateway, accounts, worldId, members, givenEntry } = givenWorldWithMembers();
		const visibility = { level: 'chosen_members' as const, memberIds: [members.tom] };
		const bren = givenEntry(accounts.lea, 'Bren', { aliases: ['le Forgeron'], visibility });
		const before = gateway.openEntry(accounts.tom, worldId, bren)!;
		gateway.deleteEntry(accounts.tom, worldId, bren);

		const trashed = gateway.openTrashedEntry(accounts.camille, worldId, bren);
		expect(trashed).toMatchObject({
			name: 'Bren',
			aliases: ['le Forgeron'],
			deletedBy: { id: members.tom, name: 'Tom' }
		});
		expect(gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren })).toEqual({ ok: true });

		const { revisionId: _, ...after } = gateway.openEntry(accounts.tom, worldId, bren)!;
		const { revisionId: __, ...unchanged } = before;
		expect(after).toEqual(unchanged);
		expect(gateway.openEntry(accounts.sam, worldId, bren)).toBeNull();
		expect(gateway.listTrash(accounts.camille, worldId)).toEqual([]);
		const history = gateway.listEntryHistory(accounts.tom, worldId, bren)!;
		expect(history.map((v) => [v.nature, v.savedBy.name, v.changed])).toEqual([
			['recovery', 'Camille', []],
			['deletion', 'Tom', []],
			['save', 'Léa', null]
		]);
	});

	it('une Note revient de même, avec sa suppression et sa restauration dans son historique', () => {
		const { gateway, accounts, worldId, givenNote } = givenWorldWithMembers();
		const noteId = givenNote(accounts.lea, 'Séance 1');
		gateway.deleteNote(accounts.tom, worldId, noteId);

		expect(gateway.openTrashedNote(accounts.camille, worldId, noteId)).toMatchObject({
			title: 'Séance 1',
			kind: { name: 'Autre' }
		});
		expect(gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'note', id: noteId })).toEqual({ ok: true });

		expect(gateway.listNotes(accounts.sam, worldId)?.map((n) => n.id)).toEqual([noteId]);
		expect(gateway.listNoteHistory(accounts.sam, worldId, noteId)?.map((v) => [v.nature, v.savedBy.name])).toEqual([
			['recovery', 'Camille'],
			['deletion', 'Tom'],
			['save', 'Léa']
		]);
	});

	it('une Fiche revient avec ses Relations, sauf celles supprimées pour elles-mêmes avant elle, et ses Mentions redeviennent des liens', () => {
		const { gateway, accounts, worldId, givenEntry, givenNote, givenRelation } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const alia = givenEntry(accounts.lea, 'Alia');
		const cael = givenEntry(accounts.lea, 'Cael');
		const kept = givenRelation(accounts.lea, alia, bren, 'sœur de');
		const deletedBefore = givenRelation(accounts.lea, cael, bren, 'ami de');
		const noteId = givenNote(accounts.lea, 'Séance 1', doc(p(t('On croise '), mention(bren, 'Bren'), t('.'))));
		gateway.deleteRelation(accounts.tom, worldId, deletedBefore);
		gateway.deleteEntry(accounts.tom, worldId, bren);

		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren });

		expect(gateway.openEntry(accounts.sam, worldId, bren)?.relations.map((r) => r.id)).toEqual([kept]);
		expect(gateway.openEntry(accounts.sam, worldId, bren)?.mentionedIn.map((n) => n.id)).toEqual([noteId]);
		expect(gateway.openNote(accounts.sam, worldId, noteId)?.text.content?.[0].content?.[1]).toEqual({
			type: 'mention',
			attrs: { id: bren, label: 'Bren' }
		});
		expect(gateway.listTrash(accounts.camille, worldId)?.map((i) => i.id)).toEqual([deletedBefore]);
	});

	it('une Mention vers la Fiche supprimée garde sa Fiche quand un autre Membre réenregistre le texte', () => {
		const { gateway, accounts, worldId, givenEntry, givenNote } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const noteId = givenNote(accounts.lea, 'Séance 1', doc(p(t('On croise '), mention(bren, 'Bren'), t('.'))));
		gateway.deleteEntry(accounts.tom, worldId, bren);
		const opened = gateway.openNote(accounts.sam, worldId, noteId)!;
		gateway.saveNote(accounts.sam, worldId, noteId, {
			title: 'Séance 1 bis',
			kindId: opened.kind.id,
			text: opened.text,
			baseRevisionId: opened.revisionId
		});

		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren });

		expect(gateway.openEntry(accounts.sam, worldId, bren)?.mentionedIn.map((n) => n.id)).toEqual([noteId]);
	});

	it('une Relation dont une extrémité est dans la Corbeille le signale, et ne se restaure qu’après cette Fiche', () => {
		const { gateway, accounts, worldId, kinds, givenEntry, givenRelation } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren');
		const alia = givenEntry(accounts.lea, 'Alia');
		const relationId = givenRelation(accounts.lea, alia, bren, 'sœur de');
		gateway.deleteRelation(accounts.tom, worldId, relationId);
		gateway.deleteEntry(accounts.tom, worldId, bren);

		const [listed] = gateway.listTrash(accounts.camille, worldId, { sort: 'relation' })!;
		expect(listed).toMatchObject({ waitingFor: [{ id: bren, name: 'Bren', kind: kinds.personnage }] });
		expect(gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'relation', id: relationId })).toEqual({
			problem: 'entry-in-trash'
		});

		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren });
		expect(gateway.listTrash(accounts.camille, worldId)).toMatchObject([{ id: relationId, waitingFor: [] }]);
		expect(gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'relation', id: relationId })).toEqual({
			ok: true
		});
		expect(gateway.openEntry(accounts.sam, worldId, bren)?.relations.map((r) => r.id)).toEqual([relationId]);
		expect(gateway.listRelationHistory(accounts.sam, worldId, relationId)?.map((v) => v.nature)).toEqual([
			'recovery',
			'deletion',
			'save'
		]);
	});

	it("l'historique d'un élément restauré ne montre pas sa suppression à qui ne le voyait pas alors", () => {
		const { gateway, accounts, worldId, givenEntry, saveVisibility } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren', { visibility: { level: 'author_and_gm', memberIds: [] } });
		gateway.deleteEntry(accounts.lea, worldId, bren);
		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren });
		saveVisibility(accounts.lea, bren, { level: 'world', memberIds: [] });

		expect(gateway.listEntryHistory(accounts.sam, worldId, bren)?.map((v) => v.nature)).toEqual(['save']);
	});
});

describe('revue : ce que la restauration doit ramener', () => {
	it('une Fiche et une Note restaurées se retrouvent par la recherche, et la Note la mentionne de nouveau', () => {
		const { gateway, accounts, worldId, givenEntry, givenNote } = givenWorldWithMembers();
		const bren = givenEntry(accounts.lea, 'Bren Zorvex', { aliases: ['Forge Zorvex'] });
		const noteId = givenNote(
			accounts.lea,
			'Séance zorvex',
			doc(p(t('On croise '), mention(bren, 'Bren Zorvex'), t('.')))
		);
		gateway.deleteNote(accounts.tom, worldId, noteId);
		gateway.deleteEntry(accounts.tom, worldId, bren);

		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'entry', id: bren });
		gateway.restoreFromTrash(accounts.camille, worldId, { sort: 'note', id: noteId });

		expect(gateway.search(accounts.sam, worldId, 'zorvex')?.hits.map((h) => h.id)).toEqual([bren, noteId]);
		expect(gateway.suggestMentions(accounts.sam, worldId, 'forge zor')?.map((s) => s.id)).toEqual([bren]);
		expect(gateway.openEntry(accounts.sam, worldId, bren)?.mentionedIn.map((n) => n.id)).toEqual([noteId]);
	});

	it('la Corbeille montre le contenu d’une Relation : libellés, Auteur et Visibilité', () => {
		const { gateway, accounts, worldId, members, givenEntry } = givenWorldWithMembers();
		const alia = givenEntry(accounts.lea, 'Alia');
		const bren = givenEntry(accounts.lea, 'Bren');
		const created = gateway.createRelation(accounts.lea, worldId, {
			fromEntryId: alia,
			toEntryId: bren,
			label: 'sœur de',
			inverseLabel: 'frère de',
			visibility: { level: 'chosen_members', memberIds: [members.tom] }
		});
		if ('problem' in created) throw new Error(created.problem);
		gateway.deleteRelation(accounts.tom, worldId, created.relationId);

		expect(gateway.listTrash(accounts.camille, worldId)).toMatchObject([
			{
				inverseLabel: 'frère de',
				author: { id: members.lea, name: 'Léa' },
				visibility: { level: 'chosen_members', members: [{ id: members.tom, name: 'Tom' }] }
			}
		]);
	});
});
