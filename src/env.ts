import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'Chemin du fichier SQLite, par exemple `local.db`.' },
	ORIGIN: {
		description:
			"L'adresse de l'application, par exemple `http://localhost:5173`. L'adresse publique ne vit qu'ici (ADR 0003)."
	},
	BETTER_AUTH_SECRET: {
		description:
			'Secret de signature des sessions : 32 caractères ou plus, à haute entropie. Voir https://www.better-auth.com/docs/installation.'
	},
	TEST_LOGIN: {
		description:
			"`true` active la connexion de test (personnes fictives). Elle n'existe de plus qu'en local : `ORIGIN` et la requête doivent désigner la machine elle-même.",
		schema: (value) => value === 'true'
	}
});
