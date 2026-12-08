// Le script de restauration de vérification : `npm run restore:check -- [copie] [--check]`.
//
// Démarre Entremondes en local sur une copie de sauvegarde (par défaut la plus récente de
// BACKUP_DIR), avec la connexion de test, pour vérifier qu'une restauration marche vraiment.
// La sauvegarde n'est pas touchée : on travaille sur une copie, dans un dossier temporaire,
// effacé à la fin. Les migrations de l'application s'appliquent à cette copie au démarrage.
//
// Le script se connecte lui-même en test. Avec `--check`, il s'arrête là (code de sortie
// non nul en cas d'échec) ; sinon il laisse l'application ouverte jusqu'à Ctrl-C.
import Database from 'better-sqlite3';
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { latestCopy } from './backup.ts';

const port = 4180;
const origin = `http://localhost:${port}`;

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const named = args.find((arg) => !arg.startsWith('--'));

function fail(message: string): never {
	console.error(`Restauration échouée : ${message}`);
	process.exit(1);
}

function chooseCopy() {
	if (named) return resolve(named);
	const destination = process.env.BACKUP_DIR;
	if (!destination) fail('donner une copie, ou la variable BACKUP_DIR (voir .env.example).');
	const latest = latestCopy(destination);
	if (!latest) fail(`aucune copie dans ${join(destination, 'base')}.`);
	return latest.file;
}

const copy = chooseCopy();
if (!existsSync(copy)) fail(`${copy} n'existe pas.`);
// Le miroir des Illustrations est à côté du dossier `base/` des copies.
const mirror = join(dirname(copy), '..', 'illustrations');

const work = mkdtempSync(join(tmpdir(), 'entremondes-restauration-'));
// À toute sortie, échec ou exception compris : arrêter l'application et effacer la copie de travail.
let app: ChildProcess | undefined;
process.on('exit', () => {
	if (app && app.exitCode === null && app.signalCode === null) app.kill();
	rmSync(work, { recursive: true, force: true });
});
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));

const database = join(work, 'entremondes.db');
const illustrations = join(work, 'illustrations');
copyFileSync(copy, database);
if (existsSync(mirror)) cpSync(mirror, illustrations, { recursive: true });
else console.warn(`Pas de miroir des Illustrations à côté de la copie (${mirror}).`);

/**
 * Ce que contient la copie, lu avant que l'application ne la migre : une copie d'avant une
 * migration peut ne pas encore avoir toutes les tables, comptées alors à zéro.
 */
function inventory() {
	const db = new Database(database, { readonly: true });
	try {
		const tables = new Set(
			db.prepare("select name from sqlite_master where type = 'table'").pluck().all()
		);
		const count = (table: string) =>
			tables.has(table)
				? (db.prepare(`select count(*) from "${table}"`).pluck().get() as number)
				: 0;
		const files = tables.has('entry_revision')
			? (db
					.prepare(
						'select distinct illustration_file from entry_revision where illustration_file is not null'
					)
					.pluck()
					.all() as string[])
			: [];
		return {
			counts: {
				Mondes: count('world'),
				Membres: count('member'),
				Fiches: count('entry'),
				Notes: count('note'),
				Relations: count('relation'),
				Illustrations: files.length
			},
			missing: files.filter((file) => !existsSync(join(illustrations, `${file}.webp`)))
		};
	} finally {
		db.close();
	}
}

const { counts, missing } = inventory();
console.log(`Copie : ${copy}`);
console.log(
	Object.entries(counts)
		.map(([what, n]) => `  ${what} : ${n}`)
		.join('\n')
);

if (!existsSync('build/index.js')) {
	console.log("Pas de build de l'application : npm run build.");
	if (spawnSync('npm', ['run', 'build'], { stdio: 'inherit' }).status !== 0)
		fail('le build a échoué.');
}
// Le build de `build/` sert tel quel : le refaire (npm run build) pour vérifier le code actuel.
console.log(`Build : build/, du ${statSync('build/index.js').mtime.toLocaleString('fr-FR')}`);

// Un autre serveur sur le port serait vérifié à la place de la copie.
const portTaken = await fetch(origin).then(
	() => true,
	() => false
);
if (portTaken) fail(`le port ${port} est déjà occupé.`);

app = spawn(process.execPath, ['build'], {
	stdio: ['ignore', 'inherit', 'inherit'],
	env: {
		...process.env,
		PORT: String(port),
		ORIGIN: origin,
		DATABASE_URL: database,
		ILLUSTRATIONS_DIR: illustrations,
		BODY_SIZE_LIMIT: '20M',
		BETTER_AUTH_SECRET: randomBytes(32).toString('base64url'),
		TEST_LOGIN: 'true',
		// Jamais la vraie application Discord : elle renverrait vers l'adresse publique.
		DISCORD_CLIENT_ID: '',
		DISCORD_CLIENT_SECRET: ''
	}
});
/** L'application a répondu : un arrêt ensuite n'est plus un échec de démarrage. */
let started = false;
let appExited = false;
app.on('exit', () => {
	appExited = true;
	if (started) fail("l'application s'est arrêtée.");
});

/** Attend que l'application réponde, ou qu'elle s'arrête d'elle-même. */
async function waitForApp() {
	const deadline = Date.now() + 60_000;
	while (Date.now() < deadline) {
		if (appExited) throw new Error("l'application s'est arrêtée au démarrage (voir plus haut).");
		try {
			if ((await fetch(`${origin}/connexion`)).ok) return;
		} catch {
			// Pas encore prête.
		}
		await new Promise((done) => setTimeout(done, 250));
	}
	throw new Error("l'application ne répond pas après une minute.");
}

/** Se connecte en test comme Léa, puis ouvre l'accueil avec la session obtenue. */
async function signInAsTestPersona() {
	const signIn = await fetch(`${origin}/connexion?/test`, {
		method: 'POST',
		headers: {
			origin,
			accept: 'text/html',
			'content-type': 'application/x-www-form-urlencoded'
		},
		body: new URLSearchParams({ persona: 'lea', suite: '/' }),
		redirect: 'manual'
	});
	const cookies = signIn.headers.getSetCookie().map((cookie) => cookie.split(';')[0]);
	if (signIn.status !== 303 || cookies.length === 0) {
		throw new Error(`la connexion de test répond ${signIn.status}, sans session.`);
	}
	const home = await fetch(`${origin}/`, {
		headers: { cookie: cookies.join('; ') },
		redirect: 'manual'
	});
	if (home.status !== 200) throw new Error(`l'accueil, connecté, répond ${home.status}.`);
}

try {
	await waitForApp();
	await signInAsTestPersona();
} catch (e) {
	fail(e instanceof Error ? e.message : String(e));
}
started = true;

console.log(
	`L'application démarre sur ${basename(copy)} et la connexion de test ouvre une session.`
);
if (missing.length === 0) console.log('Restauration vérifiée.');
else
	console.error(
		`Illustrations citées mais absentes du miroir (${missing.length}) : ${missing.join(', ')}`
	);
if (checkOnly) process.exit(missing.length > 0 ? 1 : 0);
console.log(
	`Ouvrir ${origin}/connexion et se connecter en test. Ctrl-C pour arrêter et tout effacer.`
);
