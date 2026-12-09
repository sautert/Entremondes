# Types de Note

Status: ready-for-agent

## Pourquoi

Les Notes s'accumulent au fil des séances ; sans classement, la page Notes devient difficile
à parcourir. Chaque Note reçoit un **Type**, et la page Notes peut filtrer par Type.

## Décisions (2026-12-09)

### Modèle

- Une Note a **un seul Type**, obligatoire. Le mot est le même que pour les Fiches (**Type**,
  _Kind_ dans le code), mais les Fiches et les Notes ont **chacune leur propre liste** : un Type
  de Fiche n'est jamais proposé pour une Note, et inversement.
- Le Type dit la nature du texte, jamais qui peut le lire : c'est le rôle de la Visibilité.
- Liste de départ des Types de Note : **Séance**, **Théorie**, **Réflexion perso**, **Autre**,
  dans cet ordre. Elle est créée pour chaque nouveau Monde et ajoutée aux Mondes existants.
- Tout Membre actif peut ajouter un Type de Note (même règle que `addKind` : nom requis, unique
  sans tenir compte de la casse, dans la liste des Types de Note du Monde). Pas de renommage ni de
  suppression.
- Le Type fait partie de la **Version** de la Note : il est restauré avec elle, et il peut entrer
  en **Conflit** comme le Type d'une Fiche.

### Données existantes

- Aucune Note en production (2026-12-09) : la migration ajoute seulement la liste de départ des
  Types de Note aux Mondes existants. Si une base (de développement) contient malgré tout des
  Notes, elles reçoivent le Type **Autre**, pour que la migration ne bloque pas.

### Page Notes

- Un filtre par Type au-dessus de la frise, sur le modèle de la page Fiches (`?type=<id>`) ; la
  frise reste chronologique, la plus récente en haut.
- Le filtre montre tous les Types de Note, y compris ceux à 0, chacun avec le nombre de Notes que
  le Membre **peut voir** ; il ne révèle jamais l'existence d'une Note cachée.
- Sans filtre, chaque Note de la frise porte son Type en pastille.
- « Nouvelle Note » depuis un filtre actif propose ce Type ; sans filtre, le champ Type est vide et
  doit être choisi.

### Affichage ailleurs

- Le Type s'affiche sur la page de la Note, dans la Corbeille et dans les résultats de recherche.
- Hors champ : filtrer par Type dans la recherche.
