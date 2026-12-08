// L'alerte Discord, lancée par systemd (entremondes-alert@.service) quand la sauvegarde
// échoue ou que le service est tombé pour de bon : `node ops/alert-command.ts <unité>`.
// Envoie le message au webhook DISCORD_WEBHOOK_URL, un salon privé du développeur.
import { sendAlert } from './alert.ts';

const unit = process.argv[2];
const webhook = process.env.DISCORD_WEBHOOK_URL;
if (!unit) {
	console.error('Usage : node ops/alert-command.ts <unité systemd>');
	process.exit(1);
}
if (!webhook) {
	console.error(`Pas d'alerte envoyée pour ${unit} : DISCORD_WEBHOOK_URL manque.`);
	process.exit(1);
}
try {
	await sendAlert({ webhook, unit });
} catch (e) {
	console.error(e instanceof Error ? e.message : e);
	process.exitCode = 1;
}
