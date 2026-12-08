// La commande de déploiement : `npm run deploy`, lancée depuis le dépôt à déployer, sur le PC.
// Déploie le commit courant (HEAD) : build dans ENTREMONDES_HOME/releases/<livraison>/,
// arrêt du service, sauvegarde d'avant déploiement, migrations, bascule, redémarrage.
import { execFileSync } from 'node:child_process';
import { deploy } from './deploy.ts';
import { fail, installation } from './installation.ts';

const source = process.cwd();
const changes = execFileSync('git', ['status', '--porcelain', '--untracked-files=no'], {
	cwd: source,
	encoding: 'utf8'
});
if (changes.trim()) {
	console.warn('Attention : des changements ne sont pas commités, ils ne seront pas déployés.');
}

try {
	const { release, backup } = deploy({ ...installation(), source });
	console.log(`Livraison ${release} en service.`);
	if (backup) {
		console.log(`Sauvegarde d'avant déploiement : ${backup}`);
		console.log('En cas de problème : npm run rollback');
	} else {
		console.log("Premier déploiement : base créée, pas de sauvegarde d'avant.");
	}
} catch (e) {
	fail(`Déploiement échoué : ${e instanceof Error ? e.message : e}`);
}
