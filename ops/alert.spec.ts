import { describe, expect, it } from 'vitest';
import { sendAlert } from './alert.ts';

const webhook = 'https://discord.com/api/webhooks/1/jeton';

/** Un faux Discord qui garde les messages reçus et répond `status`. */
function discord(status = 204) {
	const received: { url: string; content: unknown }[] = [];
	const fetch = async (url: string | URL | Request, init?: RequestInit) => {
		received.push({ url: String(url), content: JSON.parse(String(init?.body)).content });
		return new Response(null, { status });
	};
	return { received, fetch: fetch as typeof globalThis.fetch };
}

describe('sendAlert', () => {
	it("prévient quand la sauvegarde échoue, avec l'endroit où lire le journal", async () => {
		const { received, fetch } = discord();

		await sendAlert({ webhook, unit: 'entremondes-backup.service', fetch });

		expect(received).toEqual([
			{
				url: webhook,
				content:
					'Entremondes : la sauvegarde quotidienne a échoué. Journal : `journalctl -u entremondes-backup.service`'
			}
		]);
	});

	it('prévient quand le service est tombé et que systemd a cessé de le relancer', async () => {
		const { received, fetch } = discord();

		await sendAlert({ webhook, unit: 'entremondes.service', fetch });

		expect(received.map(({ content }) => content)).toEqual([
			'Entremondes est tombé et ne redémarre plus. Journal : `journalctl -u entremondes.service`'
		]);
	});

	it('échoue quand Discord refuse le message', async () => {
		const { fetch } = discord(404);

		await expect(sendAlert({ webhook, unit: 'entremondes.service', fetch })).rejects.toThrow(/404/);
	});
});
