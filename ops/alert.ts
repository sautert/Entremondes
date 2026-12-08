/** Le message envoyé quand l'unité systemd `unit` tombe en échec. */
function message(unit: string) {
	const journal = `Journal : \`journalctl -u ${unit}\``;
	if (unit.startsWith('entremondes-backup')) {
		return `Entremondes : la sauvegarde quotidienne a échoué. ${journal}`;
	}
	if (unit.startsWith('entremondes.')) {
		return `Entremondes est tombé et ne redémarre plus. ${journal}`;
	}
	return `Entremondes : ${unit} a échoué. ${journal}`;
}

/**
 * Prévient le développeur sur son salon Discord privé (par le webhook `webhook`) que
 * l'unité systemd `unit` est en échec : une sauvegarde a échoué, ou le service est tombé
 * et systemd a cessé de le relancer. Lève une erreur si Discord refuse le message.
 */
export async function sendAlert({
	webhook,
	unit,
	fetch = globalThis.fetch
}: {
	webhook: string;
	unit: string;
	fetch?: typeof globalThis.fetch;
}) {
	const response = await fetch(webhook, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ content: message(unit) })
	});
	if (!response.ok) throw new Error(`Discord a refusé l'alerte (${response.status}).`);
}
