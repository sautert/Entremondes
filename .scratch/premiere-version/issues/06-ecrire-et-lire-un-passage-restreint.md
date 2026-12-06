# Écrire et lire un passage restreint

Type: prototype
Status: resolved
Blocked by: 03

## Question

À quoi ressemble, à l'écran, le fait de restreindre un passage d'une Fiche à « Léa et le MJ », puis de le lire selon qu'on est Léa, Tom ou le MJ ? Et une Mention `@` en cours de frappe, avec ses suggestions ? Le prototype doit dire si le geste est assez simple pour être utilisé en pleine partie.

## Comments

- 2026-12-06 — Prototype prêt, en attente du verdict : branche locale `prototype/passage-restreint` (dossier `prototypes/passage-restreint/`, `npm install && npm run build`, puis ouvrir `dist/index.html`) ; aussi en ligne, privé : https://claude.ai/artifact/6Ga9Ah7dtQAwyYaCe4VoUM. Trois variantes du geste (A bulle de sélection, B commande `/`, C œil dans la marge), changement de lecteur Léa / Tom / Sam / Camille (MJ), modes Écrire / Lire, panneau « Côté serveur ».

## Answer

Verdict après essai du prototype (branche locale `prototype/passage-restreint`, en ligne : https://claude.ai/artifact/6Ga9Ah7dtQAwyYaCe4VoUM), le 2026-12-06 :

- **Geste : A et B ensemble.** Bulle « Restreindre » sur une sélection (avec raccourci clavier, puis `1`–`4` pour les choix courants) **et** commande `/` en début de ligne (`/léa` + Entrée ouvre un passage pour Léa et le MJ ; Entrée sur une ligne vide en fin de passage en sort). L'étiquette du passage (« 🔒 Léa et le MJ ») sert à modifier ou lever la restriction. La variante C (œil dans la marge) est écartée.
- **Granularité : le paragraphe.** Un passage restreint englobe un ou plusieurs paragraphes entiers ; pas de restriction d'un bout de phrase.
- **Aucune trace** d'un passage caché pour qui ne peut pas le voir, ni en lecture ni en écriture. Le lecteur exclu ne doit pas pouvoir deviner qu'un secret existe.
- **Une Mention affiche le nom de la Fiche**, même si on l'a trouvée par un Alias (`@forg` insère « Bren »). Les suggestions montrent le nom, le Type, l'Alias qui a correspondu, et n'incluent jamais une Fiche invisible pour celui qui écrit.

Le geste est jugé assez simple pour être utilisé en pleine partie.

Conséquence transmise à [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md) : « aucune trace » vaut pour l'écran ; reste à décider si le nœud opaque envoyé à l'éditeur (visible dans les données) est une trace acceptable, et où remettre un passage caché quand le texte autour a été effacé (le prototype le remet en fin de texte).
