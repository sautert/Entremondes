# Choisir la pile technique

Type: grilling
Status: resolved
Blocked by: 02, 03, 10

## Question

Quelle pile retient-on (framework, base de données, éditeur de texte, stockage des Illustrations, déploiement), au vu de la façon d'exposer le PC du développeur, du comparatif des piles et de celui des éditeurs ? Probablement une ADR.

## Comments

- 2026-12-06 : en session de cadrage, Tiptap 3 « a l'air prometteur » pour l'éditeur (voir la recherche sur les éditeurs). L'état des lieux du serveur sera fait plus tard avec l'ami.
- 2026-12-06 : « Connexion et invitation des Membres » est résolu. Il faut seulement la connexion Discord (pas de lien magique, donc pas de SMTP), un garde qui refuse d'ouvrir un compte sans Invitation (sauf pour le tout premier compte), et une connexion de test active seulement en local. La pile d'authentification choisie doit permettre ces trois points.
- 2026-12-06 : plus de serveur chez l'ami. La première version tournera sur le PC du développeur (Windows + WSL2), très souvent allumé, et sera rendue joignable par un tunnel (voir [Exposer Entremondes depuis un PC personnel](10-exposer-entremondes-depuis-un-pc-personnel.md)). La pile doit être simple à lancer au démarrage du PC et facile à déménager plus tard vers un vrai serveur.

## Answer

Décidé en discussion le 2026-12-06. Les recommandations des trois recherches sont toutes retenues. Voir [ADR 0003](../../../docs/adr/0003-une-application-node-sur-le-pc-exposee-par-tailscale-funnel.md).

1. **Framework** : SvelteKit 3 avec `adapter-node`, en TypeScript. `CLAUDE.md` imposera aux agents la syntaxe Svelte 5 (runes) et SvelteKit 3, pas la v2.
2. **Base de données** : SQLite, avec Drizzle et `better-sqlite3`. Bascule possible vers `node:sqlite` une fois stable. Sauvegarde par `VACUUM INTO`.
3. **Authentification** : Better Auth, avec le seul fournisseur Discord. Le garde d'Invitation est un hook qui refuse de créer un compte sans Invitation valide, sauf pour le tout premier compte. La connexion de test n'est activée que par une variable d'environnement, en local. Les tables sont générées pour Drizzle.
4. **Éditeur** : Tiptap 3. Le JSON ProseMirror est filtré par le serveur, et le HTML est rendu côté serveur par `@tiptap/static-renderer`. Pas de Yjs (voir [ADR 0002](../../../docs/adr/0002-pas-d-edition-simultanee-en-temps-reel.md)).
5. **Adresse publique** : Tailscale Funnel pour démarrer, en `*.ts.net`. **Cloudflare Tunnel avec un domaine à soi est la suite prévue**, si Funnel déçoit (bêta, plafonds de bande passante inconnus) ou au moment de déménager. L'adresse publique ne vit que dans `ORIGIN` et dans l'URL de redirection Discord, jamais dans le code.
6. **Lancement** : un processus Node sous systemd, dans une distribution WSL dédiée, démarrée avec Windows par une tâche planifiée. Pas de Docker ni de Caddy : Funnel fait le HTTPS. Mise à jour : `git pull && npm ci && npm run build`, puis redémarrage du service.
7. **Illustrations** : sur le disque, hors du dossier public, servies uniquement par une route SvelteKit qui vérifie d'abord la Visibilité de la Fiche. Elles sont réduites à l'envoi avec `sharp` (taille maximale et format WebP), pour ménager Funnel et les téléphones.
8. **Outillage** : Node 24 LTS, npm, Vitest, puis Playwright plus tard pour quelques parcours. Le CSS est celui, scopé, de chaque composant Svelte : pas de Tailwind ni de bibliothèque de composants en première version.
