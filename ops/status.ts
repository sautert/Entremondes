import { latestCopy } from './backup.ts';
import { currentRelease, type Host } from './deploy.ts';

/** Les propriétés `clé=valeur` que rend `systemctl show`. */
function properties(output: string) {
	return new Map(
		output
			.split('\n')
			.filter((line) => line.includes('='))
			.map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1)])
	);
}

function serviceLine(host: Host, home: string) {
	const shown = properties(
		host.run('systemctl', [
			'show',
			'entremondes',
			'--property=ActiveState,SubState,ActiveEnterTimestamp'
		])
	);
	const release = `livraison ${currentRelease(home) ?? 'aucune (jamais déployé)'}`;
	if (shown.get('ActiveState') === 'active') {
		return { ok: true, line: `actif depuis ${shown.get('ActiveEnterTimestamp')}, ${release}` };
	}
	return { ok: false, line: `${shown.get('ActiveState')} (${shown.get('SubState')}), ${release}` };
}

function tunnelLine(host: Host, port: number) {
	let output: string;
	try {
		output = host.run('tailscale', ['funnel', 'status']);
	} catch (e) {
		const reason = e instanceof Error ? e.message.trim() : String(e);
		return { ok: false, line: `Tailscale injoignable (${reason})` };
	}
	const address = /^(https:\/\/\S+) \(Funnel on\)$/m.exec(output)?.[1];
	if (!address) return { ok: false, line: 'fermé' };
	// Funnel mène au port d'Entremondes, sur la machine même.
	const proxy = new RegExp(`proxy http://(127\\.0\\.0\\.1|localhost):${port}\\b`);
	if (!proxy.test(output)) {
		return { ok: false, line: `ouvert, ${address}, mais ne mène pas au port ${port}` };
	}
	return { ok: true, line: `ouvert, ${address} vers le port ${port}` };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Au-delà, la sauvegarde quotidienne a manqué au moins deux fois de suite. */
const staleAfterHours = 48;

function backupLine(backups: string, now: Date) {
	const latest = latestCopy(backups);
	if (!latest) return { ok: false, line: 'aucune' };
	const { date } = latest;
	const hours = Math.floor((now.getTime() - date.getTime()) / 3_600_000);
	const when = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
	const age = `${when} (il y a ${hours} h)`;
	if (hours > staleAfterHours) return { ok: false, line: `${age}, trop ancienne` };
	return { ok: true, line: age };
}

/**
 * L'état d'Entremondes sur le PC : le service et sa livraison, le tunnel Funnel et la date de
 * la dernière sauvegarde réussie. `healthy` est faux si l'un des trois demande à regarder.
 */
export function status({
	home,
	backups,
	port,
	host,
	now = new Date()
}: {
	home: string;
	backups: string;
	port: number;
	host: Host;
	now?: Date;
}) {
	const service = serviceLine(host, home);
	const tunnel = tunnelLine(host, port);
	const backup = backupLine(backups, now);
	return {
		lines: [
			`Service : ${service.line}`,
			`Tunnel : ${tunnel.line}`,
			`Dernière sauvegarde réussie : ${backup.line}`
		],
		healthy: service.ok && tunnel.ok && backup.ok
	};
}
