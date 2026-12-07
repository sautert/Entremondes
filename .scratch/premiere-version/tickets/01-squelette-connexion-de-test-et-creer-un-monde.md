# 01 : Squelette : se connecter en test et créer un Monde

**What to build:** le premier chemin complet de l'application. En local, un développeur se connecte par la connexion de test sous un Membre fictif, crée un Monde (dont il devient le MJ), le voit dans la liste de ses Mondes et passe de l'un à l'autre. Ce ticket pose les coutures que tous les suivants réutilisent :

- SvelteKit 3 (`adapter-node`, TypeScript, Svelte 5 avec runes), SQLite par Drizzle et `better-sqlite3`, migrations vers l'avant seulement ;
- Better Auth, avec pour l'instant la seule connexion de test (Discord arrive au ticket 03) ;
- la porte (`WorldGateway`, ADR 0004) : seul module qui lit et écrit le contenu d'un Monde, appelée avec le lecteur résolu depuis la session ; les routes et `load` ne touchent jamais Drizzle ;
- le harnais de tests Vitest : base SQLite en mémoire migrée par les vraies migrations, Membres fictifs (Léa, Tom, Sam, Camille MJ), et un utilitaire de test de fuite qui cherche un marqueur dans toute la donnée rendue sérialisée ;
- un premier parcours Playwright avec la connexion de test.

Le Monde a un identifiant aléatoire ; sa liste de Types de départ est copiée à sa création (Personnage, Lieu, Faction, Objet, Événement…).

Source : spec, stories 12 à 15 ; modules 1, 5 et 6 ; Testing Decisions.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] L'application démarre en local et se construit pour `adapter-node`
- [x] La connexion de test n'existe que si une variable d'environnement l'active **et** que l'application tourne en local ; un test vérifie qu'elle est refusée hors local même avec la variable posée
- [x] Une personne connectée crée un Monde, en devient le MJ et le voit dans « mes Mondes »
- [x] On passe d'un Monde à l'autre ; un Monde dont on n'est pas Membre donne une 404
- [x] Le Monde a un identifiant aléatoire et reçoit la liste de Types de départ
- [x] Les tests Vitest appellent la porte sur une base en mémoire migrée par les vraies migrations, avec les Membres fictifs
- [x] Un utilitaire de test de fuite (recherche d'un marqueur dans la donnée sérialisée) existe et est utilisé au moins une fois
- [x] Un parcours Playwright se connecte en test et crée un Monde

## Comments

- 2026-12-07 : fait. La connexion de test est un plugin Better Auth (`src/lib/server/auth/test-login.ts`) ; elle exige `TEST_LOGIN=true`, un `ORIGIN` local **et** une requête locale (adresse de connexion de bouclage, en-tête `Host` sur la machine, aucun en-tête de proxy). Elle n'a pas d'adresse HTTP (`SERVER_ONLY`) : seule l'action de `/connexion` l'appelle. Les migrations s'appliquent au démarrage de l'application. Parcours Playwright : `npm run test:e2e` (sur Alpine, `PLAYWRIGHT_CHROMIUM=/usr/bin/chromium`).
