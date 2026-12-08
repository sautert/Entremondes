import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync
} from 'node:fs';
import { basename, join } from 'node:path';
import { backUpBeforeDeploy, restoreCopy, timestamp, type BackupPlace } from './backup.ts';

/** Ce que le déploiement demande au PC : lancer une commande, qui lève une erreur si elle échoue. */
export interface Host {
	/** Lance `command` dans le dossier `cwd` et rend ce qu'elle écrit. */
	run(command: string, args: string[], cwd?: string): string;
}

export interface Installation {
	/** Le dossier d'Entremondes sur le PC : `releases/`, `current`, `shared/.env`. */
	home: string;
	/** La base, les Illustrations et le dossier des sauvegardes. */
	place: BackupPlace;
	host: Host;
}

const service = 'entremondes';

/** Le nombre de livraisons gardées dans `releases/`, la livraison servie comprise. */
export const keptReleases = 3;

/** Efface les livraisons les plus anciennes au-delà de `keptReleases`, jamais la livraison servie. */
function pruneReleases(home: string) {
	const served = currentRelease(home);
	const releases = readdirSync(join(home, 'releases')).sort().reverse();
	for (const release of releases.slice(keptReleases)) {
		if (release !== served)
			rmSync(join(home, 'releases', release), { recursive: true, force: true });
	}
}

/**
 * Démarre le service. `reset-failed` d'abord : une livraison qui plantait au démarrage a pu
 * épuiser la limite de redémarrages de systemd, qui refuserait sinon de le relancer.
 */
function start(host: Host) {
	host.run('sudo', ['systemctl', 'reset-failed', service]);
	host.run('sudo', ['systemctl', 'start', service]);
}

/** Redémarre le service après l'échec `failure`, puis relance `failure`, sans la masquer. */
function restartAfter(host: Host, failure: unknown): never {
	try {
		start(host);
	} catch (e) {
		const why = (error: unknown) => (error instanceof Error ? error.message : String(error));
		throw new Error(`${why(failure)} ; le redémarrage a échoué aussi : ${why(e)}`, {
			cause: failure
		});
	}
	throw failure;
}

/**
 * Un déploiement réussi : la livraison mise en place, celle qu'elle remplace et la copie
 * d'avant (`null` au premier déploiement, qui crée la base).
 */
interface Deployment {
	release: string;
	previous: string | null;
	backup: string | null;
}

const historyFile = (home: string) => join(home, 'deploiements.json');

/** Les déploiements réussis, du plus ancien au plus récent. */
function readHistory(home: string): Deployment[] {
	const file = historyFile(home);
	return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
}

function writeHistory(home: string, history: Deployment[]) {
	const next = `${historyFile(home)}.suivant`;
	writeFileSync(next, JSON.stringify(history, null, '\t') + '\n');
	renameSync(next, historyFile(home));
}

/** La livraison servie par le lien `current`, ou `null` avant le premier déploiement. */
export function currentRelease(home: string) {
	const link = join(home, 'current');
	return existsSync(link) ? basename(readlinkSync(link)) : null;
}

/** Efface la base `database` et son journal WAL. */
function removeDatabase(database: string) {
	for (const file of ['', '-wal', '-shm']) rmSync(`${database}${file}`, { force: true });
}

/** Le nom d'une livraison : sa date de déploiement, heure locale, puis son commit. Se trie par date. */
const releaseName = (date: Date, commit: string) => `${timestamp(date)}_${commit}`;

/** Fait pointer le lien `current` sur `release` d'un seul coup (renommage d'un nouveau lien). */
function switchCurrent(home: string, release: string) {
	const next = join(home, 'current.suivant');
	rmSync(next, { force: true });
	symlinkSync(join('releases', release), next);
	renameSync(next, join(home, 'current'));
}

/**
 * Déploie le commit courant du dépôt `source` :
 * 1. build dans `releases/<livraison>/`, pendant que la livraison en place tourne encore ;
 * 2. arrêt du service, puis sauvegarde d'avant déploiement (rien ne s'écrit plus après) ;
 * 3. migrations, bascule du lien `current`, redémarrage.
 *
 * Un échec au build laisse tourner la livraison en place. Un échec après l'arrêt remet la
 * base d'avant et redémarre la livraison en place.
 *
 * Au premier déploiement, la base n'existe pas encore : les migrations la créent, et il n'y
 * a pas de sauvegarde d'avant. Un échec efface alors la base à moitié créée.
 */
export function deploy({
	home,
	source,
	place,
	host,
	now = new Date()
}: Installation & { source: string; now?: Date }) {
	const commit = host.run('git', ['-C', source, 'rev-parse', '--short', 'HEAD']).trim();
	const release = releaseName(now, commit);
	const dir = join(home, 'releases', release);
	mkdirSync(join(home, 'releases'), { recursive: true });

	try {
		host.run('git', ['clone', '--quiet', source, dir]);
		host.run('git', ['-C', dir, 'checkout', '--quiet', '--detach', commit]);
		symlinkSync(join(home, 'shared', '.env'), join(dir, '.env'));
		host.run('npm', ['ci'], dir);
		host.run('npm', ['run', 'build'], dir);
	} catch (e) {
		// Le service n'a pas été touché : il suffit d'effacer la livraison inachevée.
		rmSync(dir, { recursive: true, force: true });
		throw e;
	}

	const previous = currentRelease(home);
	const fresh = !existsSync(place.database);
	let backup: string | null = null;
	try {
		host.run('sudo', ['systemctl', 'stop', service]);
		if (!fresh) backup = backUpBeforeDeploy(place, release).copy;
		host.run('node', ['--env-file=.env', 'ops/migrate.ts'], dir);
		switchCurrent(home, release);
	} catch (e) {
		// Rien n'a été écrit depuis l'arrêt : la livraison en place repart sur la base d'avant,
		// et la livraison ratée disparaît (elle ne doit pas compter parmi les livraisons gardées).
		rmSync(dir, { recursive: true, force: true });
		if (backup) restoreCopy(backup, place.database);
		if (fresh) removeDatabase(place.database);
		restartAfter(host, e);
	}
	writeHistory(home, [...readHistory(home), { release, previous, backup }]);
	start(host);
	pruneReleases(home);
	return { release, backup };
}

/**
 * Annule le dernier déploiement : remet la livraison qu'il a remplacée et la base telle
 * qu'elle était juste avant lui. Ce qui a été écrit depuis est perdu.
 */
export function rollBack({ home, place, host }: Installation) {
	const history = readHistory(home);
	const last = history.at(-1);
	if (!last?.previous) throw new Error('aucun déploiement à annuler.');
	if (!existsSync(join(home, 'releases', last.previous))) {
		throw new Error(`la livraison précédente ${last.previous} n'existe plus.`);
	}
	if (!last.backup || !existsSync(last.backup)) throw new Error(`la copie ${last.backup} n'existe plus.`);

	host.run('sudo', ['systemctl', 'stop', service]);
	try {
		restoreCopy(last.backup, place.database);
		switchCurrent(home, last.previous);
		writeHistory(home, history.slice(0, -1));
	} catch (e) {
		restartAfter(host, e);
	}
	start(host);
	return { release: last.previous, abandoned: last.release };
}
