# Vérifier un changement

## Préparer un worktree

Dans un worktree neuf, lance `npm ci` (environ 30 s). `better-sqlite3` s'y compile : le PC a besoin de `python3`, `make` et `g++` (`apk add python3 make g++`).

Garde son propre `node_modules` au worktree : un lien symbolique vers celui du checkout principal casse `svelte-check`.

## Avant de rendre la main

- `npm run verify` : formatage (Prettier), types (`svelte-check`), tests unitaires. C'est aussi ce que lance la CI (`.github/workflows/verify.yml`) à chaque push.
- `npm run format` remet en forme selon `.prettierrc`. Lance-le avant `verify` ; ne lance pas `npx prettier` sans la config du dépôt.
- `npm run test:e2e` : les parcours Playwright. `playwright.config.ts` règle déjà le Chromium du système, 2 navigateurs en parallèle et une reprise : un parcours marqué « flaky » a expiré une fois puis passé.
