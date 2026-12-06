# Options de pile TypeScript auto-hébergée

Type: research
Status: resolved
Blocked by:

## Question

Quelles piles TypeScript conviennent à une petite application web auto-hébergée sur un serveur Linux modeste, pour un développeur seul qui vient du PHP/JS et travaille avec des agents ?

À couvrir, avec sources primaires :

- Frameworks full-stack ou serveur + client (par ex. Next.js, SvelteKit, Remix/React Router, Nuxt, Hono/Fastify + SPA) : maturité, simplicité d'auto-hébergement sans plateforme dédiée, consommation mémoire.
- Base de données : SQLite contre PostgreSQL pour quelques utilisateurs ; ORM / query builders TypeScript (Drizzle, Prisma, Kysely).
- Stockage des Illustrations (disque local contre stockage objet) et comment les servir en respectant la Visibilité.
- Authentification : bibliothèques gérant la connexion via Discord (OAuth2) et/ou par lien magique.
- Déploiement : Docker Compose, processus Node simple, mises à jour.

Livrable : un comparatif court avec une recommandation argumentée, pas une décision (elle se prend dans « Choisir la pile technique »).

## Answer

Pour quelques amis sur un petit serveur, une pile en un seul processus suffit : SvelteKit (`adapter-node`) + SQLite (`better-sqlite3`) + Drizzle + Better Auth (Discord et lien magique).
Les Illustrations vont sur le disque local et passent par une route qui vérifie la Visibilité (avec `X-Accel-Redirect` en option si nginx est devant). Caddy gère le HTTPS et Docker Compose (ou systemd) le déploiement.
PostgreSQL, le stockage objet et Prisma (en transition vers une v8) n'apportent rien à cette échelle. Lucia est dépréciée et Auth.js est désormais maintenu par l'équipe Better Auth.
Alternative si l'on préfère React : React Router en mode framework. Next.js marche en auto-hébergement, mais il est plus complexe que nécessaire.

Détail : [research/02-options-de-pile-typescript.md](../research/02-options-de-pile-typescript.md)
