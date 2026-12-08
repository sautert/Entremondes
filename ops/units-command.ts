// Prépare les unités systemd d'Entremondes : `npm run units`. Remplit les modèles de
// ops/systemd/ (dossier ENTREMONDES_HOME, utilisateur, chemin de node) et les écrit dans
// ENTREMONDES_HOME/systemd/, d'où on les copie dans /etc/systemd/system (voir ops/README.md).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { userInfo } from 'node:os';
import { join } from 'node:path';
import { home } from './installation.ts';

const templates = join(import.meta.dirname, 'systemd');
const target = join(home, 'systemd');
mkdirSync(target, { recursive: true });
for (const name of readdirSync(templates)) {
	const unit = readFileSync(join(templates, name), 'utf8')
		.replaceAll('@HOME@', home)
		.replaceAll('@USER@', userInfo().username)
		.replaceAll('@NODE@', process.execPath);
	writeFileSync(join(target, name), unit);
	console.log(join(target, name));
}
