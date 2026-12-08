// La commande de sauvegarde : `npm run backup`. Lit DATABASE_URL, ILLUSTRATIONS_DIR et
// BACKUP_DIR dans l'environnement (ou le fichier `.env`). Code de sortie non nul en cas
// d'échec : le timer systemd et le déploiement s'y fient.
import { backUp } from './backup.ts';

function required(name: string) {
	const value = process.env[name];
	if (!value) throw new Error(`La variable ${name} manque (voir .env.example).`);
	return value;
}

try {
	const { copy } = backUp({
		database: required('DATABASE_URL'),
		illustrations: required('ILLUSTRATIONS_DIR'),
		destination: required('BACKUP_DIR')
	});
	console.log(`Sauvegarde réussie : ${copy}`);
} catch (e) {
	console.error(`Sauvegarde échouée : ${e instanceof Error ? e.message : e}`);
	process.exitCode = 1;
}
