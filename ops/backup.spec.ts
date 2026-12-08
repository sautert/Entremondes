import Database from 'better-sqlite3';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { backUp } from './backup.ts';

let root: string;
let database: string;
let illustrations: string;
let destination: string;
/** La connexion de l'application qui tourne pendant la sauvegarde. */
let running: Database.Database;

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'entremondes-sauvegarde-'));
	database = join(root, 'entremondes.db');
	illustrations = join(root, 'illustrations');
	destination = join(root, 'sauvegardes');
	mkdirSync(illustrations);
	running = new Database(database);
	running.pragma('journal_mode = WAL');
	running.exec("create table fiche (nom text); insert into fiche values ('Bren')");
});

afterEach(() => {
	running.close();
	rmSync(root, { recursive: true, force: true });
});

/** Les noms de la table `fiche` dans la copie. */
function namesIn(copy: string) {
	const db = new Database(copy, { readonly: true });
	try {
		return db.prepare('select nom from fiche').pluck().all();
	} finally {
		db.close();
	}
}

describe('backUp', () => {
	it('copie la base, écritures encore dans le journal WAL comprises, et les Illustrations', () => {
		writeFileSync(join(illustrations, 'a.webp'), 'image a');
		running.exec("insert into fiche values ('Le Forgeron')");

		const { copy } = backUp({
			database,
			illustrations,
			destination,
			now: new Date(2026, 11, 8, 3)
		});

		expect(copy).toBe(join(destination, 'base', 'entremondes-2026-12-08_03-00-00.db'));
		expect(namesIn(copy)).toEqual(['Bren', 'Le Forgeron']);
		expect(readFileSync(join(destination, 'illustrations', 'a.webp'), 'utf8')).toBe('image a');
	});

	it('recopie à la sauvegarde suivante les Illustrations arrivées entre-temps', () => {
		writeFileSync(join(illustrations, 'a.webp'), 'image a');
		backUp({ database, illustrations, destination, now: new Date(2026, 11, 8, 3) });
		writeFileSync(join(illustrations, 'b.webp'), 'image b');

		backUp({ database, illustrations, destination, now: new Date(2026, 11, 9, 3) });

		const mirror = join(destination, 'illustrations');
		expect(readdirSync(mirror).sort()).toEqual(['a.webp', 'b.webp']);
		expect(readFileSync(join(mirror, 'b.webp'), 'utf8')).toBe('image b');
	});

	it('efface les copies de trop (7 quotidiennes, 4 hebdomadaires) et rien d’autre', () => {
		const copies = join(destination, 'base');
		mkdirSync(copies, { recursive: true });
		const earlier = [
			'entremondes-2026-11-01_03-00-00.db',
			...[1, 2, 3, 4, 5, 6, 7].map((day) => `entremondes-2026-12-0${day}_03-00-00.db`)
		];
		for (const name of [...earlier, 'à garder.txt']) writeFileSync(join(copies, name), '');

		backUp({ database, illustrations, destination, now: new Date(2026, 11, 8, 3) });

		// Le 1er décembre tombe : son jour n'est plus des 7 derniers et sa semaine garde le 6.
		// Le 1er novembre reste, dernière copie de la troisième semaine qui en a une.
		expect(readdirSync(copies).sort()).toEqual([
			'entremondes-2026-11-01_03-00-00.db',
			'entremondes-2026-12-02_03-00-00.db',
			'entremondes-2026-12-03_03-00-00.db',
			'entremondes-2026-12-04_03-00-00.db',
			'entremondes-2026-12-05_03-00-00.db',
			'entremondes-2026-12-06_03-00-00.db',
			'entremondes-2026-12-07_03-00-00.db',
			'entremondes-2026-12-08_03-00-00.db',
			'à garder.txt'
		]);
	});

	it("échoue sans laisser de copie ni effacer les anciennes quand le dossier des Illustrations n'existe pas", () => {
		const copies = join(destination, 'base');
		mkdirSync(copies, { recursive: true });
		const earlier = [1, 2, 3, 4, 5, 6, 7].map((day) => `entremondes-2026-12-0${day}_03-00-00.db`);
		for (const name of earlier) writeFileSync(join(copies, name), '');

		expect(() =>
			backUp({
				database,
				illustrations: join(root, 'mal-configuré'),
				destination,
				now: new Date(2026, 11, 8, 3)
			})
		).toThrow();

		expect(readdirSync(copies).sort()).toEqual(earlier);
	});

	it('échoue sans laisser de copie ni effacer les anciennes quand la base est abîmée', () => {
		const copies = join(destination, 'base');
		mkdirSync(copies, { recursive: true });
		const earlier = [1, 2, 3, 4, 5, 6, 7].map((day) => `entremondes-2026-12-0${day}_03-00-00.db`);
		for (const name of earlier) writeFileSync(join(copies, name), '');
		running.exec(
			"with recursive n(i) as (select 1 union all select i + 1 from n where i < 2000) insert into fiche select 'Fiche ' || i from n"
		);
		running.pragma('wal_checkpoint(TRUNCATE)');
		running.close();
		const bytes = readFileSync(database);
		bytes.fill(0xff, 4096, bytes.length - 4096);
		writeFileSync(database, bytes);

		expect(() =>
			backUp({ database, illustrations, destination, now: new Date(2026, 11, 8, 3) })
		).toThrow();

		expect(readdirSync(copies).sort()).toEqual(earlier);
		running = new Database(':memory:');
	});
});
