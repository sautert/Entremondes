// Applique les migrations Drizzle à la base DATABASE_URL, comme l'application le fait en
// l'ouvrant. Le déploiement la lance dans le dossier de la nouvelle livraison, service arrêté.
import { openDatabase } from '../src/lib/server/db/open-database.ts';

const database = process.env.DATABASE_URL;
if (!database) {
	console.error('La variable DATABASE_URL manque.');
	process.exit(1);
}
openDatabase(database).$client.close();
console.log('Migrations appliquées.');
