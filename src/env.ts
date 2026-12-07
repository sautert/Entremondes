import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'Chemin du fichier SQLite, par exemple `local.db`.' },
	ILLUSTRATIONS_DIR: {
		description:
			"Dossier des Illustrations, par exemple `illustrations` : hors de `static`, puisqu'elles ne sont servies qu'après le contrôle de Visibilité. Il est créé au besoin et se sauvegarde avec la base."
	},
	ORIGIN: {
		description:
			"L'adresse de l'application, par exemple `http://localhost:5173`. L'adresse publique ne vit qu'ici (ADR 0003)."
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret de signature des sessions : 32 caractères ou plus, à haute entropie. Voir https://www.better-auth.com/docs/installation.'
	},
	DISCORD_CLIENT_ID: {
		description:
			"Identifiant de l'application Discord (Developer Portal, OAuth2). Sans lui, pas de connexion Discord. L'URL de redirection à y déclarer est `ORIGIN` suivi de `/api/auth/callback/discord`.",
		schema: (value) => value || undefined
	},
	DISCORD_CLIENT_SECRET: {
		description: "Secret de l'application Discord (Developer Portal, OAuth2).",
		schema: (value) => value || undefined
	},
	TEST_LOGIN: {
		description:
			"`true` active la connexion de test (personnes fictives). Elle n'existe de plus qu'en local : `ORIGIN` et la requête doivent désigner la machine elle-même.",
		schema: (value) => value === 'true'
	}
});
