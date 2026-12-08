import Database from 'better-sqlite3';
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	rmSync,
	writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { deploy, rollBack, type Host } from './deploy.ts';

let root: string;
let home: string;
let database: string;
let illustrations: string;
let destination: string;
/** Les commandes lancées, dans l'ordre, sous la forme « commande arg arg (dossier) ». */
let commands: string[];
/** Le prochain commit de la source, et les commandes qui doivent échouer. */
let commit: string;
let failing: RegExp | undefined;

/**
 * Un faux PC : git clone crée le dossier de la livraison, `npm run build` y écrit un build
 * portant le commit, `systemctl` et la migration ne font que se noter.
 */
const host: Host = {
	run(command, args, cwd) {
		const line = [command, ...args].join(' ') + (cwd ? ` (${cwd})` : '');
		commands.push(line);
		if (command === 'git' && args.includes('rev-parse')) return `${commit}\n`;
		if (command === 'git' && args[0] === 'clone') mkdirSync(args.at(-1)!, { recursive: true });
		if (command === 'npm' && args.join(' ') === 'run build') {
			mkdirSync(join(cwd!, 'build'));
			writeFileSync(join(cwd!, 'build', 'index.js'), commit);
		}
		if (command === 'node' && args.includes('ops/migrate.ts')) {
			const db = new Database(database);
			db.exec("create table if not exists fiche (nom text); insert into fiche values ('Migrée')");
			db.close();
		}
		// Une commande qui échoue a pu faire une partie de son travail.
		if (failing?.test(line)) throw new Error(`${command} a échoué`);
		return '';
	}
};

/** Les noms de la table `fiche` dans la base `file`. */
function namesIn(file: string) {
	const db = new Database(file, { readonly: true });
	try {
		return db.prepare('select nom from fiche').pluck().all();
	} finally {
		db.close();
	}
}

function setUp() {
	root = mkdtempSync(join(tmpdir(), 'entremondes-deploiement-'));
	home = join(root, 'entremondes');
	database = join(home, 'data', 'entremondes.db');
	illustrations = join(home, 'data', 'illustrations');
	destination = join(root, 'sauvegardes');
	mkdirSync(illustrations, { recursive: true });
	mkdirSync(join(home, 'shared'));
	writeFileSync(join(home, 'shared', '.env'), 'ORIGIN=https://exemple\n');
	const db = new Database(database);
	db.exec("create table fiche (nom text); insert into fiche values ('Bren')");
	db.close();
	commands = [];
	failing = undefined;
}

const place = () => ({ database, illustrations, destination });

function deployCommit(sha: string, now: Date) {
	commit = sha;
	return deploy({
		home,
		source: join(root, 'source'),
		place: place(),
		host,
		now
	});
}

/** Le build servi par le lien `current`. */
const servedBuild = () => readFileSync(join(home, 'current', 'build', 'index.js'), 'utf8');

beforeEach(setUp);
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('deploy', () => {
	it('construit la livraison dans son propre dossier, la migre, bascule current et redémarre', () => {
		const { release } = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30));

		expect(release).toBe('2026-12-08_21-30-00_a1b2c3d');
		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', release));
		expect(servedBuild()).toBe('a1b2c3d');
		expect(readFileSync(join(home, 'current', '.env'), 'utf8')).toBe('ORIGIN=https://exemple\n');
		const dir = join(home, 'releases', release);
		expect(commands.filter((line) => !line.startsWith('git'))).toEqual([
			`npm ci (${dir})`,
			`npm run build (${dir})`,
			'sudo systemctl stop entremondes',
			`node --env-file=.env ops/migrate.ts (${dir})`,
			'sudo systemctl reset-failed entremondes',
			'sudo systemctl start entremondes'
		]);
	});
	it('sauvegarde la base avant les migrations, à part des copies quotidiennes', () => {
		const { release, backup } = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30));

		expect(backup).toBe(join(destination, 'avant-deploiement', `entremondes-avant-${release}.db`));
		expect(namesIn(backup!)).toEqual(['Bren']);
		expect(namesIn(database)).toEqual(['Bren', 'Migrée']);
		expect(existsSync(join(destination, 'base'))).toBe(false);
	});
	it("crée la base au premier déploiement, sans sauvegarde d'avant puisqu'il n'y a rien à sauver", () => {
		rmSync(database);

		const { release, backup } = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30));

		expect(backup).toBeNull();
		expect(namesIn(database)).toEqual(['Migrée']);
		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', release));
		expect(existsSync(join(destination, 'avant-deploiement'))).toBe(false);
	});
	it('ne laisse pas de base à moitié migrée quand le premier déploiement échoue', () => {
		rmSync(database);
		failing = /ops\/migrate\.ts/;

		expect(() => deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30))).toThrow(/^node a échoué/);

		expect(readdirSync(join(home, 'data'))).toEqual(['illustrations']);
		expect(existsSync(join(home, 'current'))).toBe(false);
	});
	it("laisse tourner la livraison en place, sans l'arrêter, quand le build échoue", () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30)).release;
		commands = [];
		failing = /^npm run build/;

		expect(() => deployCommit('e4f5a6b', new Date(2026, 11, 9, 21, 30))).toThrow();

		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', first));
		expect(commands.filter((line) => line.includes('systemctl'))).toEqual([]);
		expect(existsSync(join(home, 'releases', '2026-12-09_21-30-00_e4f5a6b'))).toBe(false);
	});
	it("remet la base d'avant et redémarre la livraison en place quand une migration échoue", () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30)).release;
		commands = [];
		failing = /ops\/migrate\.ts/;

		expect(() => deployCommit('e4f5a6b', new Date(2026, 11, 9, 21, 30))).toThrow();

		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', first));
		expect(namesIn(database)).toEqual(['Bren', 'Migrée']);
		expect(existsSync(join(home, 'releases', '2026-12-09_21-30-00_e4f5a6b'))).toBe(false);
		expect(commands.filter((line) => line.includes('systemctl'))).toEqual([
			'sudo systemctl stop entremondes',
			'sudo systemctl reset-failed entremondes',
			'sudo systemctl start entremondes'
		]);
	});
	it("redémarre la livraison en place, sans migrer, quand la sauvegarde d'avant échoue", () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30)).release;
		commands = [];
		rmSync(illustrations, { recursive: true });

		expect(() => deployCommit('e4f5a6b', new Date(2026, 11, 9, 21, 30))).toThrow();

		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', first));
		expect(commands.filter((line) => !line.startsWith('git') && !line.startsWith('npm'))).toEqual([
			'sudo systemctl stop entremondes',
			'sudo systemctl reset-failed entremondes',
			'sudo systemctl start entremondes'
		]);
	});
	it("garde l'erreur de la migration quand la livraison en place ne redémarre pas non plus", () => {
		deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30));
		failing = /ops\/migrate\.ts|systemctl start/;

		expect(() => deployCommit('e4f5a6b', new Date(2026, 11, 9, 21, 30))).toThrow(/^node a échoué/);
	});

	it('ne garde que les trois dernières livraisons', () => {
		const releases = ['a1', 'b2', 'c3', 'd4', 'e5'].map(
			(sha, day) => deployCommit(sha, new Date(2026, 11, day + 1, 21, 30)).release
		);

		expect(readdirSync(join(home, 'releases'))).toEqual(releases.slice(2));
	});
});

describe('rollBack', () => {
	it("revient à la livraison précédente sur la base d'avant le déploiement", () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30)).release;
		const before = namesIn(database);
		const second = deployCommit('e4f5a6b', new Date(2026, 11, 9, 21, 30)).release;
		const db = new Database(database);
		db.exec("insert into fiche values ('Écrite après')");
		db.close();
		commands = [];

		const { release, abandoned } = rollBack({ home, place: place(), host });

		expect({ release, abandoned }).toEqual({
			release: first,
			abandoned: second
		});
		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', first));
		expect(namesIn(database)).toEqual(before);
		expect(commands).toEqual([
			'sudo systemctl stop entremondes',
			'sudo systemctl reset-failed entremondes',
			'sudo systemctl start entremondes'
		]);
	});
	it("refuse, sans arrêter le service, quand aucune livraison n'a été remplacée", () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 8, 21, 30)).release;
		commands = [];

		expect(() => rollBack({ home, place: place(), host })).toThrow(/aucun déploiement/);

		expect(readlinkSync(join(home, 'current'))).toBe(join('releases', first));
		expect(commands).toEqual([]);
	});

	it('remonte une livraison de plus à chaque retour arrière', () => {
		const first = deployCommit('a1b2c3d', new Date(2026, 11, 7, 21, 30)).release;
		const second = deployCommit('e4f5a6b', new Date(2026, 11, 8, 21, 30)).release;
		deployCommit('c7d8e9f', new Date(2026, 11, 9, 21, 30));

		expect(rollBack({ home, place: place(), host }).release).toBe(second);
		expect(rollBack({ home, place: place(), host }).release).toBe(first);
		expect(namesIn(database)).toEqual(['Bren', 'Migrée']);
		expect(() => rollBack({ home, place: place(), host })).toThrow(/aucun déploiement/);
	});
});
