// Le retour arrière : `npm run rollback`. Remet la livraison d'avant le dernier déploiement
// et la base telle qu'elle était juste avant lui : ce qui a été écrit depuis est perdu.
import { rollBack } from './deploy.ts';
import { fail, installation } from './installation.ts';

try {
	const { release, abandoned } = rollBack(installation());
	console.log(`Livraison ${abandoned} abandonnée : ${release} est de nouveau en service,`);
	console.log('sur la base sauvegardée juste avant le déploiement abandonné.');
} catch (e) {
	fail(`Retour arrière échoué : ${e instanceof Error ? e.message : e}`);
}
