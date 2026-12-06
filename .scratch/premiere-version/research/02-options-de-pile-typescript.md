# Options de pile TypeScript auto-hébergée

Recherche pour le ticket [02-options-de-pile-typescript](../issues/02-options-de-pile-typescript.md). État au 2026-12-06. Versions relevées sur le registre npm (`https://registry.npmjs.org/<paquet>`) à cette date.

## Comparatif des frameworks

| Option | Version (npm, 2026-12-06) | Auto-hébergement sans plateforme | Remarques |
|---|---|---|---|
| **Next.js** (React) | 16.5.0 ([npm](https://registry.npmjs.org/next)) | `next start` ou Docker ; optimisation d'images, Proxy, cache/ISR fonctionnent sur une instance avec disque persistant ([guide](https://nextjs.org/docs/app/guides/self-hosting)) | Le guide insiste sur un reverse proxy devant, et sur des réglages (clé de chiffrement des Server Functions, `deploymentId`, cache partagé) dès qu'on a plusieurs instances ([guide](https://nextjs.org/docs/app/guides/self-hosting)). Sur Linux glibc, l'optimisation d'images peut demander un réglage de l'allocateur mémoire ([guide](https://nextjs.org/docs/app/guides/self-hosting)). |
| **SvelteKit** (Svelte) | kit 3.5.0, svelte 5.60.2 ; la branche 2.x reste publiée (tag `version-2` 2.70.4) ([npm](https://registry.npmjs.org/@sveltejs/kit)) | `adapter-node` produit un serveur Node autonome : `node build`, variables `PORT`, `ORIGIN`, `BODY_SIZE_LIMIT` ([doc](https://svelte.dev/docs/kit/adapter-node)) | La v3 est une majeure récente, avec un guide de migration ([doc](https://svelte.dev/docs/kit/introduction)). Derrière un proxy, il faut régler `PROTOCOL_HEADER`/`HOST_HEADER` ou `ORIGIN`, sinon les envois de formulaires sont refusés ([doc](https://svelte.dev/docs/kit/adapter-node)). |
| **React Router** (mode framework, ex-Remix) | 8.5.3 ; 7.x maintenue (7.18.7) ([npm](https://registry.npmjs.org/react-router)) | Modèles officiels Node/Docker, dont `node-postgres` avec Drizzle ([doc](https://reactrouter.com/start/framework/deploying)) | Remix v2 a été fondu dans React Router v7. Remix 3 part sur une autre base que React ([blog Remix](https://remix.run/blog/wake-up-remix)). |
| **Nuxt** (Vue) | 4.7.1 ([npm](https://registry.npmjs.org/nuxt)) | `node .output/server/index.mjs` (preset `node-server` par défaut), PM2 documenté ([doc](https://nuxt.com/docs/4.x/getting-started/deployment)) | Écosystème Vue. |
| **Hono / Fastify + SPA** | hono 4.13.23, fastify 5.12.8 ([npm](https://registry.npmjs.org/hono), [npm](https://registry.npmjs.org/fastify)) | Hono tourne sur Node via `@hono/node-server`, `serveStatic` compris ([doc](https://hono.dev/docs/getting-started/nodejs)) | Deux projets à assembler (API, client, routage, rendu) : plus de colle à écrire soi-même. |

**Mémoire** : aucune des documentations officielles consultées ne donne de chiffres de consommation. Il faudra mesurer sur le serveur.

**Runtime** : seules les versions LTS sont recommandées en production ; aujourd'hui ce sont Node 26, 24 et 22 ([nodejs.org](https://nodejs.org/en/about/previous-releases)). Node exécute nativement le TypeScript « effaçable » (stable depuis v25.2/v24.12), sans vérification de types, sans `enum` et sans lire `tsconfig.json` ([doc](https://nodejs.org/api/typescript.html)). `tsc` reste donc utile pour vérifier les types.

## Base de données et accès

- **SQLite suffit largement** : « tout site de moins de 100K hits/jour devrait bien fonctionner avec SQLite ». Ses limites sont un seul écrivain à la fois et l'accès direct depuis plusieurs machines ([sqlite.org](https://www.sqlite.org/whentouse.html)). Pour quelques amis, aucune de ces limites ne joue. Un seul fichier facilite aussi la sauvegarde : `VACUUM INTO` produit une copie cohérente ([sqlite.org](https://www.sqlite.org/lang_vacuum.html#vacuuminto)). PostgreSQL n'apporterait ici qu'un service de plus à faire tourner.
- **Pilotes** : `better-sqlite3` (13.2.0) ou le module intégré `node:sqlite`, en « Release candidate » depuis Node v25.7 ([doc](https://nodejs.org/api/sqlite.html)).
- **Drizzle** (0.45.4 ; une 1.0 est en bêta) : schéma en TypeScript, pilotes `better-sqlite3`, `node:sqlite` et libSQL, migrations via `drizzle-kit` ([doc](https://orm.drizzle.team/docs/get-started-sqlite), [npm](https://registry.npmjs.org/drizzle-orm)).
- **Prisma** : la v7 (nov. 2025) a abandonné le moteur Rust et impose des *driver adapters* ([annonce](https://www.prisma.io/blog/announcing-prisma-orm-7-0-0)). Au 2026-12-04, le tag npm `latest` pointe vers une RC 8.0.0, ce qui signale une transition en cours ([npm](https://registry.npmjs.org/prisma)).
- **Kysely** (0.29.9) : query builder typé, sans ORM, pour SQLite et PostgreSQL, avec migrations up/down ([doc](https://kysely.dev/docs/getting-started)).

## Authentification

- **Better Auth** (1.7.29) gère la connexion Discord (`socialProviders.discord`, callback `/api/auth/callback/discord`) ([doc](https://www.better-auth.com/docs/authentication/discord)). Son plugin `magicLink` gère le lien magique (5 min par défaut), mais l'envoi d'e-mail reste à fournir ([doc](https://www.better-auth.com/docs/plugins/magic-link)). Il prend en charge SQLite via `better-sqlite3` ou `node:sqlite` ([doc](https://www.better-auth.com/docs/adapters/sqlite)), et dispose d'un adaptateur Drizzle dont la CLI génère le schéma ([doc](https://www.better-auth.com/docs/adapters/drizzle)). Le projet a rejoint Vercel en juillet 2026 en se disant toujours « open source, framework and platform agnostic » ([blog](https://better-auth.com/blog/better-auth-joins-vercel)).
- **Auth.js** (NextAuth) est maintenu par l'équipe Better Auth depuis sept. 2025. Celle-ci conseille Better Auth pour les nouveaux projets ([blog](https://better-auth.com/blog/authjs-joins-better-auth)). La v5 de `next-auth` est toujours en bêta (5.0.0-beta.32) ([npm](https://registry.npmjs.org/next-auth)).
- **Lucia** est dépréciée depuis mars 2025 et n'existe plus que sous forme de guide et de code à copier ([lucia-auth.com](https://lucia-auth.com/)). C'est une option pédagogique, mais tout est à écrire soi-même.
- Remarque : Discord ne renvoie pas d'e-mail pour les comptes inscrits par téléphone ([doc](https://www.better-auth.com/docs/authentication/discord)). Lier un compte Discord à une adresse pour le lien magique n'est donc pas garanti.

## Illustrations et Visibilité

Avec un seul serveur, le **disque local** suffit : un volume Docker ou un dossier hors de la racine publique, sauvegardé avec la base. Comme une Illustration partage la Visibilité de sa Fiche, elle ne doit jamais être servie comme fichier statique public. Il faut une route applicative qui vérifie la Visibilité puis renvoie le fichier. Pour ne pas faire transiter les octets par Node, l'application peut répondre `X-Accel-Redirect` vers une location nginx `internal`, inaccessible directement depuis l'extérieur ([nginx](https://nginx.org/en/docs/http/ngx_http_core_module.html#internal)). La doc Hono recommande elle aussi de garder les fichiers protégés hors du dossier servi ([doc](https://hono.dev/docs/getting-started/nodejs)). Un stockage objet (S3 et compatibles) n'apporte rien à cette échelle.

## Déploiement

- **Docker Compose** : sur un seul serveur, un fichier d'override de production suffit. Pour mettre à jour, `docker compose build web && docker compose up --no-deps -d web` ([docs.docker.com](https://docs.docker.com/compose/how-tos/production/)).
- **Processus Node simple** : `node build` (SvelteKit) ou `node .output/server/index.mjs` (Nuxt), sous systemd ou PM2 ([doc SvelteKit](https://svelte.dev/docs/kit/adapter-node), [doc Nuxt](https://nuxt.com/docs/4.x/getting-started/deployment)).
- **HTTPS** : Caddy obtient et renouvelle automatiquement les certificats, à condition que le DNS pointe vers le serveur et que les ports 80 et 443 soient ouverts ([caddyserver.com](https://caddyserver.com/docs/automatic-https)). nginx fait aussi l'affaire, mais demande plus de configuration.

## Recommandation argumentée (pas une décision)

**SvelteKit + `adapter-node`, SQLite (`better-sqlite3`, ou `node:sqlite` quand il sera stable) + Drizzle, Better Auth (Discord + lien magique), Illustrations sur disque servies par une route qui vérifie la Visibilité, Caddy devant, déployé par Docker Compose** (ou systemd si l'ami préfère éviter Docker).

Arguments :

1. **Proximité avec le bagage PHP/JS.** Un composant Svelte ressemble à du HTML, avec des `load` serveur et des form actions. C'est proche d'une page PHP, et ce modèle est plus simple que les Server Components de Next.js. Ce point relève de mon jugement, pas d'une source.
2. **Un seul processus, une sortie Node autonome**, documentée pour l'auto-hébergement ([doc](https://svelte.dev/docs/kit/adapter-node)).
3. **SQLite avec Drizzle : rien à administrer.** Pas de service de base, le schéma est en TypeScript lisible par les agents, et Better Auth sait générer ses tables pour Drizzle.
4. **Better Auth couvre les deux modes de connexion voulus** et reste la voie recommandée par les mainteneurs d'Auth.js.

Points de vigilance. SvelteKit 3 est une majeure récente : vérifier que la doc et les agents suivent bien la v3. L'envoi d'e-mails pour le lien magique demande un service SMTP. Il faudra mesurer la mémoire sur le serveur réel.

Si le développeur préfère React, **React Router (mode framework)** est l'alternative la plus proche. Il a un modèle de Node/Docker officiel avec Drizzle et la plus grande base de connaissances chez les agents. Next.js fonctionne en auto-hébergement, mais il est plus complexe que nécessaire pour ce projet.
