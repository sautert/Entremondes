// L'état d'Entremondes sur le PC : `npm run status`. Code de sortie non nul si le service,
// le tunnel ou la sauvegarde demandent à être regardés.
import { home, host, loadSharedEnv, required } from './installation.ts';
import { status } from './status.ts';

loadSharedEnv();
const { lines, healthy } = status({
	home,
	backups: required('BACKUP_DIR'),
	port: Number(process.env.PORT || 3000),
	host
});
for (const line of lines) console.log(line);
if (!healthy) {
	console.log('\nJournaux : journalctl -u entremondes, journalctl -u entremondes-backup');
	process.exitCode = 1;
}
