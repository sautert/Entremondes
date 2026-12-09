## Svelte et SvelteKit

L'application est en **Svelte 5** et **SvelteKit 3** (choix et raisons : `docs/adr/0003-une-application-node-sur-le-pc-exposee-par-tailscale-funnel.md`). Les exemples Svelte 4 ou SvelteKit 2 abondent en ligne et dans les données d'entraînement :

- écris les composants avec les **runes** (`$state`, `$derived`, `$effect`, `$props`), les événements en attributs (`onclick`) et les contenus passés en snippets (`{#snippet}`, `{@render}`) ;
- avant d'utiliser une API de SvelteKit, vérifie-la dans la doc de la v3 (svelte.dev/docs/kit) ou dans les types de `@sveltejs/kit` installés.

## Vérifier

Avant de rendre la main, et pour préparer un worktree : `docs/agents/verification.md`.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix), recorded as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
