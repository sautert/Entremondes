import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Host } from './deploy.ts';
import { status } from './status.ts';

let root: string;
let home: string;
let backups: string;
/** Ce que répondent `systemctl show entremondes` et `tailscale funnel status`. */
let service: string;
let funnel: string | Error;

const host: Host = {
	run(command, args) {
		if (command === 'systemctl' && args.includes('entremondes')) return service;
		if (command === 'tailscale') {
			if (funnel instanceof Error) throw funnel;
			return funnel;
		}
		throw new Error(`commande inattendue : ${command} ${args.join(' ')}`);
	}
};

const running = [
	'ActiveState=active',
	'SubState=running',
	'ActiveEnterTimestamp=Tue 2026-12-08 21:30:05 CET',
	''
].join('\n');

const open = [
	'# Funnel on:',
	'#     - https://pc.exemple.ts.net',
	'',
	'https://pc.exemple.ts.net (Funnel on)',
	'|-- / proxy http://127.0.0.1:3000',
	''
].join('\n');

beforeEach(() => {
	root = mkdtempSync(join(tmpdir(), 'entremondes-etat-'));
	home = join(root, 'entremondes');
	backups = join(root, 'sauvegardes');
	mkdirSync(join(home, 'releases', '2026-12-08_21-30-00_a1b2c3d'), { recursive: true });
	symlinkSync(join('releases', '2026-12-08_21-30-00_a1b2c3d'), join(home, 'current'));
	mkdirSync(join(backups, 'base'), { recursive: true });
	writeFileSync(join(backups, 'base', 'entremondes-2026-12-08_05-00-00.db'), '');
	writeFileSync(join(backups, 'base', 'entremondes-2026-12-07_05-00-00.db'), '');
	service = running;
	funnel = open;
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const now = new Date(2026, 11, 8, 22);
const check = () => status({ home, backups, port: 3000, host, now });

describe('status', () => {
	it('affiche le service, sa livraison, le tunnel et la dernière sauvegarde réussie', () => {
		const { lines, healthy } = check();

		expect(lines).toEqual([
			'Service : actif depuis Tue 2026-12-08 21:30:05 CET, livraison 2026-12-08_21-30-00_a1b2c3d',
			'Tunnel : ouvert, https://pc.exemple.ts.net vers le port 3000',
			'Dernière sauvegarde réussie : 08/12/2026 05:00 (il y a 17 h)'
		]);
		expect(healthy).toBe(true);
	});
	it('signale un service tombé', () => {
		service = 'ActiveState=failed\nSubState=failed\nActiveEnterTimestamp=\n';

		expect(check()).toMatchObject({
			lines: { 0: 'Service : failed (failed), livraison 2026-12-08_21-30-00_a1b2c3d' },
			healthy: false
		});
	});

	it('signale un tunnel fermé, Funnel arrêté ou Tailscale injoignable', () => {
		funnel = 'No serve config\n';
		expect(check()).toMatchObject({ lines: { 1: 'Tunnel : fermé' }, healthy: false });

		funnel = new Error('failed to connect to local tailscaled');
		expect(check()).toMatchObject({
			lines: { 1: 'Tunnel : Tailscale injoignable (failed to connect to local tailscaled)' },
			healthy: false
		});
	});

	it("signale un tunnel qui mène ailleurs qu'à Entremondes", () => {
		funnel = open.replace('127.0.0.1:3000', '127.0.0.1:5173');

		expect(check()).toMatchObject({
			lines: { 1: 'Tunnel : ouvert, https://pc.exemple.ts.net, mais ne mène pas au port 3000' },
			healthy: false
		});
	});

	it('signale une sauvegarde de plus de deux jours, ou aucune', () => {
		const later = new Date(2026, 11, 10, 6);
		expect(status({ home, backups, port: 3000, host, now: later })).toMatchObject({
			lines: { 2: 'Dernière sauvegarde réussie : 08/12/2026 05:00 (il y a 49 h), trop ancienne' },
			healthy: false
		});

		rmSync(join(backups, 'base'), { recursive: true });
		expect(check()).toMatchObject({
			lines: { 2: 'Dernière sauvegarde réussie : aucune' },
			healthy: false
		});
	});
});
