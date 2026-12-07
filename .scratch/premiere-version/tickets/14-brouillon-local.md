# 14 : Brouillon local

**What to build:** le texte en cours d'un Membre est gardé dans son navigateur (par Monde et par élément, avec la Version de départ). Après un plantage ou une coupure, il est proposé à la réouverture, puis soumis à la même détection de Conflit à l'enregistrement. Rien n'est publié tant que le Membre n'a pas enregistré. Le brouillon est effacé quand l'enregistrement réussit. Ce ticket prévoit aussi un moyen d'effacer tous les brouillons d'un Monde, dont le ticket 17 se servira au retrait d'un Membre.

Source : spec, stories 104, 105 ; module 7.

**Blocked by:** 13

**Status:** done

- [x] Le brouillon est gardé pendant la frappe et proposé à la réouverture
- [x] Un brouillon retrouvé passe par la détection de Conflit
- [x] Le brouillon est effacé après un enregistrement réussi
- [x] On peut effacer tous les brouillons d'un Monde
- [x] Parcours Playwright : brouillon retrouvé après rechargement

## Comments

- Le brouillon garde tout le formulaire (nom, Alias, Type, Visibilité, texte), pas seulement le texte : c'est ce que le Membre perdrait. Il est rangé par Monde, par Membre (un navigateur peut servir à plusieurs comptes, et le brouillon peut contenir des passages restreints) et par élément, avec la Version de départ dans ses champs.
- Couvert : modifier une Fiche, une Note, une Relation ; créer une Fiche ou une Note (`nouvelle-fiche`, `nouvelle-note`). Pas la création d'une Relation (`relier`), courte.
- Retrouvé, il est proposé avant le formulaire (« Reprendre le brouillon » / « Écarter le brouillon »), sans dire si l'élément a changé depuis : ce changement pourrait être dans un passage invisible pour le Membre (ADR 0004). « Annuler » l'efface.
- Pour le ticket 17 : `clearWorldDrafts(localStorage, worldId)` dans `src/lib/local-drafts.ts` efface les brouillons d'un Monde, tous Membres confondus.
- Le brouillon ne garde pas la Version vue lors d'un Conflit (`overRevisionId`) : repris plus tard, il repart de sa Version de départ et le Conflit se montre de nouveau au lieu d'être écrasé sans choix (ADR 0002).
- Reste ouvert : le brouillon d'un élément devenu invisible ou supprimé n'est jamais proposé ni effacé (sa page est une 404) ; seul `clearWorldDrafts` le retire.
