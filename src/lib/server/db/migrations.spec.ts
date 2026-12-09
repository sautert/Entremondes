import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { temporaryIllustrationFolder } from '../testing/test-bed.ts';
import { createWorldGateway } from '../world-gateway.ts';
import * as schema from './schema.ts';

const migrationsFolder = resolve('drizzle');

/** Un dossier de migrations qui s'arrête à la migration `tag` (comprise) : la base d'une livraison d'avant. */
function migrationsUpTo(tag: string) {
	const folder = mkdtempSync(join(tmpdir(), 'entremondes-migrations-'));
	cpSync(migrationsFolder, folder, { recursive: true });
	const journalFile = join(folder, 'meta', '_journal.json');
	const journal = JSON.parse(readFileSync(journalFile, 'utf8'));
	const last = journal.entries.findIndex((e: { tag: string }) => e.tag === tag);
	if (last < 0) throw new Error(`Migration inconnue : ${tag}`);
	journal.entries = journal.entries.slice(0, last + 1);
	writeFileSync(journalFile, JSON.stringify(journal));
	return folder;
}

/** Une base migrée jusqu'à `tag`, que `upgrade` migre ensuite par toutes les migrations. */
function databaseAt(tag: string) {
	const client = new Database(':memory:');
	client.pragma('foreign_keys = ON');
	const db = drizzle({ client, schema });
	migrate(db, { migrationsFolder: migrationsUpTo(tag) });
	return {
		client,
		upgrade() {
			migrate(db, { migrationsFolder });
			return createWorldGateway(db, temporaryIllustrationFolder());
		}
	};
}

const emptyDoc = JSON.stringify({ type: 'doc', content: [{ type: 'paragraph' }] });

describe('les Types de Note sur une base existante', () => {
	it('les Mondes existants reçoivent la liste de départ, et leurs Notes le Type « Autre »', () => {
		const { client, upgrade } = databaseAt('0011_couleur-du-monde');
		client.exec(`
			INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				VALUES ('compte-camille', 'Camille', 'camille@test', 1, 0, 0);
			INSERT INTO world (id, name, invite_token, created_by) VALUES ('monde-1', 'Les Terres Brisées', 'jeton-1', 'compte-camille');
			INSERT INTO world (id, name, invite_token, created_by) VALUES ('monde-2', 'Port-Sel', 'jeton-2', 'compte-camille');
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-1', 'monde-1', 'compte-camille', 'Camille', 'camille', 1);
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-2', 'monde-2', 'compte-camille', 'Camille', 'camille', 1);
			INSERT INTO note (id, world_id, author_id, current_revision_id) VALUES ('note-1', 'monde-1', 'membre-1', 'version-2');
			INSERT INTO note_revision (id, note_id, author_id, nature, title, visibility, chosen_member_ids, text)
				VALUES ('version-1', 'note-1', 'membre-1', 'save', 'Séance 1', 'world', '[]', '${emptyDoc}');
			INSERT INTO note_revision (id, note_id, author_id, nature, title, visibility, chosen_member_ids, text)
				VALUES ('version-2', 'note-1', 'membre-1', 'save', 'Séance 1 bis', 'world', '[]', '${emptyDoc}');
		`);

		const gateway = upgrade();

		const camille = { id: 'compte-camille' };
		for (const worldId of ['monde-1', 'monde-2']) {
			expect(gateway.openWorld(camille, worldId)?.noteKinds.map((k) => k.name)).toEqual([
				'Séance',
				'Théorie',
				'Réflexion perso',
				'Autre'
			]);
		}
		const autre = gateway.openWorld(camille, 'monde-1')!.noteKinds[3];
		expect(gateway.openNote(camille, 'monde-1', 'note-1')).toMatchObject({ title: 'Séance 1 bis', kind: autre });
		expect(gateway.openNoteRevision(camille, 'monde-1', 'note-1', 'version-1')).toMatchObject({ kind: autre });
		expect(gateway.listNoteHistory(camille, 'monde-1', 'note-1')).toHaveLength(2);
	});
});

describe('la Datation sur une base existante', () => {
	it('les Fiches existantes n’ont pas de Datation, et restent lisibles et modifiables', () => {
		const { client, upgrade } = databaseAt('0012_types-de-note');
		client.exec(`
			INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				VALUES ('compte-camille', 'Camille', 'camille@test', 1, 0, 0);
			INSERT INTO world (id, name, invite_token, created_by) VALUES ('monde-1', 'Les Terres Brisées', 'jeton-1', 'compte-camille');
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-1', 'monde-1', 'compte-camille', 'Camille', 'camille', 1);
			INSERT INTO kind (id, world_id, name, position) VALUES ('type-1', 'monde-1', 'Événement', 0);
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-1', 'monde-1', 'membre-1', 'version-2');
			INSERT INTO entry_revision (id, entry_id, author_id, nature, name, kind_id, aliases, text)
				VALUES ('version-1', 'fiche-1', 'membre-1', 'save', 'La Chute', 'type-1', '[]', '${emptyDoc}');
			INSERT INTO entry_revision (id, entry_id, author_id, nature, name, kind_id, aliases, text)
				VALUES ('version-2', 'fiche-1', 'membre-1', 'save', 'La Chute de Valmor', 'type-1', '[]', '${emptyDoc}');
		`);

		const gateway = upgrade();

		const camille = { id: 'compte-camille' };
		const opened = gateway.openEntry(camille, 'monde-1', 'fiche-1');
		expect(opened).toMatchObject({ name: 'La Chute de Valmor', dating: null });
		expect(gateway.openEntryRevision(camille, 'monde-1', 'fiche-1', 'version-1')).toMatchObject({ dating: null });
		expect(gateway.listEntryHistory(camille, 'monde-1', 'fiche-1')?.map((v) => v.changed)).toEqual([['name'], null]);
		const dating = { form: 'instant', start: { year: 250, month: null, day: null, approximate: true } } as const;
		gateway.saveEntry(camille, 'monde-1', 'fiche-1', {
			name: opened!.name,
			kindId: opened!.kind.id,
			aliases: [],
			text: opened!.text,
			dating,
			baseRevisionId: opened!.revisionId
		});
		expect(gateway.openEntry(camille, 'monde-1', 'fiche-1')?.dating).toEqual(dating);
	});
});

describe('les réglages de la Frise sur une base existante', () => {
	it('les Mondes existants n’ont ni libellé d’ère ni Date en cours, et leur MJ peut les régler', () => {
		const { client, upgrade } = databaseAt('0013_datation');
		client.exec(`
			INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				VALUES ('compte-camille', 'Camille', 'camille@test', 1, 0, 0);
			INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				VALUES ('compte-lea', 'Léa', 'lea@test', 1, 0, 0);
			INSERT INTO world (id, name, invite_token, created_by) VALUES ('monde-1', 'Les Terres Brisées', 'jeton-1', 'compte-camille');
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-1', 'monde-1', 'compte-camille', 'Camille', 'camille', 1);
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-2', 'monde-1', 'compte-lea', 'Léa', 'léa', 0);
			INSERT INTO kind (id, world_id, name, position) VALUES ('type-1', 'monde-1', 'Événement', 0);
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-1', 'monde-1', 'membre-1', 'version-1');
			INSERT INTO entry_revision (id, entry_id, author_id, nature, name, kind_id, aliases, text, dating)
				VALUES ('version-1', 'fiche-1', 'membre-1', 'save', 'La Chute de Valmor', 'type-1', '[]', '${emptyDoc}',
					'{"form":"instant","start":{"year":-120,"month":null,"day":null,"approximate":true}}');
		`);

		const gateway = upgrade();

		const camille = { id: 'compte-camille' };
		const lea = { id: 'compte-lea' };
		expect(gateway.openWorld(lea, 'monde-1')).toMatchObject({
			name: 'Les Terres Brisées',
			eraLabels: { positive: null, negative: null },
			currentDate: null
		});
		expect(gateway.timeline(lea, 'monde-1')?.map((f) => f.name)).toEqual(['La Chute de Valmor']);
		expect(
			gateway.setTimelineSettings(camille, 'monde-1', {
				eraLabels: { positive: 'ap. C.', negative: 'av. C.' },
				currentDate: { year: 612, month: 5, day: 12 }
			})
		).toEqual({ ok: true });
		expect(gateway.openWorld(lea, 'monde-1')).toMatchObject({
			eraLabels: { positive: 'ap. C.', negative: 'av. C.' },
			currentDate: { year: 612, month: 5, day: 12, approximate: false }
		});
	});
});

describe("l'ordre de la Frise sur une base existante", () => {
	const dated = (year: number, approximate = false) =>
		JSON.stringify({ form: 'instant', start: { year, month: null, day: null, approximate } });
	const period = (start: number, end: number) =>
		JSON.stringify({
			form: 'period',
			start: { year: start, month: null, day: null, approximate: false },
			end: { year: end, month: null, day: null, approximate: false }
		});

	it('garde aux faits de même rang l’ordre où ils ont reçu ce rang, et les Fiches restent modifiables', () => {
		const { client, upgrade } = databaseAt('0014_reglages-de-la-frise');
		const revision = (id: string, entryId: string, nature: string, name: string, dating: string | null) => `
			INSERT INTO entry_revision (id, entry_id, author_id, nature, name, kind_id, aliases, text, dating)
				VALUES ('${id}', '${entryId}', 'membre-1', '${nature}', '${name}', 'type-1', '[]', '${emptyDoc}',
					${dating === null ? 'NULL' : `'${dating}'`});`;
		// Les Fiches sont créées dans l'ordre inverse de celui de la Frise, et leurs dernières
		// Versions ne suivent pas non plus cet ordre.
		client.exec(`
			INSERT INTO user (id, name, email, email_verified, created_at, updated_at)
				VALUES ('compte-camille', 'Camille', 'camille@test', 1, 0, 0);
			INSERT INTO world (id, name, invite_token, created_by) VALUES ('monde-1', 'Les Terres Brisées', 'jeton-1', 'compte-camille');
			INSERT INTO member (id, world_id, user_id, name, name_key, is_game_master)
				VALUES ('membre-1', 'monde-1', 'compte-camille', 'Camille', 'camille', 1);
			INSERT INTO kind (id, world_id, name, position) VALUES ('type-1', 'monde-1', 'Événement', 0);
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-e', 'monde-1', 'membre-1', 'v0');
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-d', 'monde-1', 'membre-1', 'v8');
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-c', 'monde-1', 'membre-1', 'v6');
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-b', 'monde-1', 'membre-1', 'v2');
			INSERT INTO entry (id, world_id, author_id, current_revision_id) VALUES ('fiche-a', 'monde-1', 'membre-1', 'v4');
			${revision('v0', 'fiche-e', 'save', 'Sans date', null)}
			${revision('v1', 'fiche-a', 'save', 'A', dated(312))}
			${revision('v2', 'fiche-b', 'save', 'B', dated(312, true))}
			${revision('v3', 'fiche-c', 'save', 'C', dated(100))}
			${revision('v4', 'fiche-a', 'save', 'A', period(312, 320))}
			${revision('v5', 'fiche-d', 'save', 'D', dated(312))}
			${revision('v6', 'fiche-c', 'save', 'C', dated(312))}
			${revision('v7', 'fiche-d', 'deletion', 'D', dated(312))}
			${revision('v8', 'fiche-d', 'recovery', 'D', dated(312))}
		`);

		const gateway = upgrade();

		const camille = { id: 'compte-camille' };
		const names = () => gateway.timeline(camille, 'monde-1')?.map((f) => f.name);
		expect(names()).toEqual(['A', 'B', 'C', 'D']);
		expect(gateway.moveOnTimeline(camille, 'monde-1', 'fiche-c', 'up')).toEqual({ ok: true });
		expect(names()).toEqual(['A', 'C', 'B', 'D']);

		const opened = gateway.openEntry(camille, 'monde-1', 'fiche-e')!;
		gateway.saveEntry(camille, 'monde-1', 'fiche-e', {
			name: 'E',
			kindId: opened.kind.id,
			aliases: [],
			text: opened.text,
			dating: JSON.parse(dated(312)),
			baseRevisionId: opened.revisionId
		});
		expect(names()).toEqual(['A', 'C', 'B', 'D', 'E']);
	});
});
