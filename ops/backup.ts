import Database from 'better-sqlite3';
import {
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	readdirSync,
	renameSync,
	rmSync,
	statSync
} from 'node:fs';
import { dirname, join } from 'node:path';
import { copiesToKeep } from './rotation.ts';

export interface BackupPlace {
	/** Le fichier SQLite de l'application (`DATABASE_URL`). */
	database: string;
	/** Le dossier des Illustrations (`ILLUSTRATIONS_DIR`). */
	illustrations: string;
	/** Le dossier des sauvegardes, côté Windows (`BACKUP_DIR`). */
	destination: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** `date` en heure locale, sous la forme `AAAA-MM-JJ_HH-MM-SS` : se trie comme les dates. */
export function timestamp(date: Date) {
	const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	const time = `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;
	return `${day}_${time}`;
}

/** Le nom d'une copie prise à `date`. */
const copyName = (date: Date) => `entremondes-${timestamp(date)}.db`;

const copyPattern = /^entremondes-(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})\.db$/;

/** Les copies de la base rangées dans `copies`, avec leur date ; les autres fichiers n'en sont pas. */
function listCopies(copies: string) {
	return readdirSync(copies).flatMap((name) => {
		const match = copyPattern.exec(name);
		if (!match) return [];
		const [year, month, day, hours, minutes, seconds] = match.slice(1).map(Number);
		return [{ name, date: new Date(year, month - 1, day, hours, minutes, seconds) }];
	});
}

/** Efface les copies que la rotation ne garde pas. */
function rotate(copies: string) {
	const all = listCopies(copies);
	const kept = new Set(copiesToKeep(all.map(({ date }) => date)));
	for (const { name, date } of all) if (!kept.has(date)) rmSync(join(copies, name));
}

/** Une copie cohérente de la base, prise dans une transaction de lecture. */
function vacuumInto(database: string, copy: string) {
	const source = new Database(database, {
		readonly: true,
		fileMustExist: true
	});
	try {
		source.prepare('vacuum into ?').run(copy);
	} finally {
		source.close();
	}
}

/** Lève une erreur si `PRAGMA integrity_check` trouve un défaut dans la base `file`. */
function checkIntegrity(file: string) {
	const db = new Database(file, { readonly: true, fileMustExist: true });
	try {
		const problems = db.pragma('integrity_check', { simple: false }) as {
			integrity_check: string;
		}[];
		const report = problems.map((row) => row.integrity_check);
		if (report.join() !== 'ok') {
			throw new Error(`Copie abîmée (integrity_check) : ${report.join(' ; ')}`);
		}
	} finally {
		db.close();
	}
}

/**
 * Sauvegarde la base et les Illustrations dans `destination` :
 * - `base/` : une copie cohérente de la base par `VACUUM INTO`, même pendant que
 *   l'application écrit, vérifiée par `PRAGMA integrity_check`. On garde 7 copies
 *   quotidiennes et 4 hebdomadaires (voir `copiesToKeep`) ;
 * - `illustrations/` : le dossier des Illustrations en miroir.
 *
 * Lève une erreur si la copie ne peut être prise ou est abîmée, ou si les Illustrations
 * ne peuvent être recopiées (dossier introuvable compris) : aucune copie de la base n'est
 * alors gardée, ni effacée.
 */
export function backUp({
	database,
	illustrations,
	destination,
	now = new Date()
}: BackupPlace & { now?: Date }) {
	const copies = join(destination, 'base');
	const copy = join(copies, copyName(now));
	takeCopy({ database, illustrations, destination }, copy);
	rotate(copies);
	return { copy };
}

/**
 * La sauvegarde prise par le déploiement de la livraison `release`, une fois le service
 * arrêté : comme `backUp`, mais rangée dans `avant-deploiement/`, hors rotation, pour
 * qu'une sauvegarde quotidienne du même jour ne l'efface pas. Le retour arrière la restaure.
 */
export function backUpBeforeDeploy(place: BackupPlace, release: string) {
	const copy = join(place.destination, 'avant-deploiement', `entremondes-avant-${release}.db`);
	takeCopy(place, copy);
	return { copy };
}

/**
 * Écrit dans `copy` une copie vérifiée de la base, puis recopie les Illustrations. La copie
 * n'a son nom définitif qu'une fois tout réussi ; sinon, rien n'est laissé.
 */
function takeCopy({ database, illustrations, destination }: BackupPlace, copy: string) {
	mkdirSync(dirname(copy), { recursive: true });
	const partial = `${copy}.partielle`;
	rmSync(partial, { force: true });

	try {
		vacuumInto(database, partial);
		checkIntegrity(partial);
		// Les Illustrations après la base : celles qu'elle cite sont toutes déjà écrites.
		mirrorIllustrations(illustrations, join(destination, 'illustrations'));
	} catch (e) {
		rmSync(partial, { force: true });
		throw e;
	}
	renameSync(partial, copy);
}

/**
 * Recopie les Illustrations absentes du miroir ou de taille différente. L'application n'en
 * efface ni n'en réécrit jamais : le miroir n'efface rien non plus.
 */
function mirrorIllustrations(illustrations: string, mirror: string) {
	cpSync(illustrations, mirror, {
		recursive: true,
		filter: (from, to) => {
			const source = statSync(from);
			return source.isDirectory() || !existsSync(to) || source.size !== statSync(to).size;
		}
	});
}

/** La copie de la base la plus récente dans `destination`, ou `null` s'il n'y en a pas. */
export function latestCopy(destination: string) {
	const copies = join(destination, 'base');
	if (!existsSync(copies)) return null;
	const [latest] = listCopies(copies).sort((a, b) => b.date.getTime() - a.date.getTime());
	return latest ? { file: join(copies, latest.name), date: latest.date } : null;
}

/**
 * Remet la copie `copy` à la place de la base `database`, application arrêtée : la copie
 * est d'abord écrite à côté, puis renommée d'un seul coup, journal WAL de l'ancienne effacé.
 */
export function restoreCopy(copy: string, database: string) {
	const next = `${database}.restauration`;
	copyFileSync(copy, next);
	for (const journal of ['-wal', '-shm']) rmSync(`${database}${journal}`, { force: true });
	renameSync(next, database);
}
