import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { resolve } from 'node:path';
import * as schema from './schema.ts';

// Résolu depuis le dossier de l'application : le build d'adapter-node déplace les modules.
const migrationsFolder = resolve(process.env.MIGRATIONS_FOLDER ?? 'drizzle');

/**
 * Ouvre la base SQLite et lui applique les migrations Drizzle (vers l'avant seulement).
 * `':memory:'` donne une base vierge, migrée par les mêmes migrations que la vraie.
 */
export function openDatabase(filename: string) {
	const client = new Database(filename);
	client.pragma('foreign_keys = ON');
	if (filename !== ':memory:') client.pragma('journal_mode = WAL');
	const db = drizzle({ client, schema });
	migrate(db, { migrationsFolder });
	return db;
}

export type Db = ReturnType<typeof openDatabase>;
