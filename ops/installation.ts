// Ce que les commandes d'exploitation (deploy, rollback, status) savent de l'installation
// d'Entremondes sur le PC. Son dossier est ENTREMONDES_HOME (par défaut ~/entremondes) :
//
//   shared/.env          la configuration de production (voir .env.example)
//   releases/<livraison>/  une livraison construite par `npm run deploy`
//   current              lien vers la livraison servie
//   deploiements.json    les déploiements réussis, pour `npm run rollback`
//   systemd/             les unités systemd préparées par `npm run units`
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import type { Host, Installation } from './deploy.ts';

export const home = process.env.ENTREMONDES_HOME || join(homedir(), 'entremondes');
export const sharedEnv = join(home, 'shared', '.env');

export function fail(message: string): never {
	console.error(message);
	process.exit(1);
}

/** Charge `shared/.env` : les variables déjà posées dans l'environnement gardent leur valeur. */
export function loadSharedEnv() {
	if (!existsSync(sharedEnv)) fail(`${sharedEnv} manque : voir ops/README.md, « Installation ».`);
	process.loadEnvFile(sharedEnv);
}

export function required(name: string) {
	const value = process.env[name];
	if (!value) fail(`La variable ${name} manque dans ${sharedEnv} (voir .env.example).`);
	return value;
}

/** Un chemin de la configuration, qui doit être absolu : un chemin relatif suivrait la livraison. */
function absolute(name: string) {
	const value = required(name);
	if (!isAbsolute(value)) fail(`${name} doit être un chemin absolu dans ${sharedEnv} : ${value}`);
	return value;
}

/** Les commandes du PC. `npm` et `sudo` écrivent directement dans le terminal. */
export const host: Host = {
	run(command, args, cwd) {
		const program = command === 'node' ? process.execPath : command;
		const shown = command === 'npm' || command === 'sudo';
		const output = execFileSync(program, args, {
			cwd,
			encoding: 'utf8',
			stdio: ['inherit', shown ? 'inherit' : 'pipe', 'inherit']
		});
		return output ?? '';
	}
};

/** L'installation de production, d'après `shared/.env`. */
export function installation(): Installation {
	loadSharedEnv();
	return {
		home,
		place: {
			database: absolute('DATABASE_URL'),
			illustrations: absolute('ILLUSTRATIONS_DIR'),
			destination: absolute('BACKUP_DIR')
		},
		host
	};
}
