# 06 : Notes

**What to build:** un Membre écrit une Note avec un titre, un texte et une Visibilité, l'ouvre et la modifie façon wiki ; chaque enregistrement crée une Version. La liste des Notes est triée par date. Tout ce qu'a apporté le ticket 05 vaut pour les Notes : niveaux, affichage relatif à l'Auteur, 404 identique, listes et compteurs filtrés.

Source : spec, stories 36, 37, 48.

**Blocked by:** 05

**Status:** ready-for-agent

- [x] Créer, ouvrir et modifier une Note (titre, texte, Visibilité)
- [x] La liste des Notes est triée par date
- [x] Tests de fuite (page de Note, liste et compteurs) pour un exclu, un Membre choisi, l'Auteur et le MJ

## Comments

- « Triée par date » est lu comme : par date de création de la Note, la plus récente d'abord. Modifier une Note ne la déplace pas dans la liste ; la date affichée (liste et page) est aussi celle de sa création. La porte fixe cette date elle-même.
- Le compteur de la liste des Notes est leur nombre total (« Notes (3) »), sans autre découpage.
- Comme pour les Fiches, la Visibilité est portée par la Version (`note_revision.visibility`, `chosen_member_ids`), et s'exclure soi-même mène à la liste des Notes.
