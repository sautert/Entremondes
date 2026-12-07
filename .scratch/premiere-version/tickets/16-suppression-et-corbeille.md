# 16 : Suppression et Corbeille

**What to build:** tout Membre supprime ce qu'il voit (Fiche, Note, Relation), après confirmation, avec un message « Supprimé · Annuler » qui lui laisse quelques secondes pour se rattraper. La suppression est douce. Pour un Membre qui n'est pas MJ, un élément supprimé ne laisse aucune trace : page 404, absent des listes, des compteurs, de la recherche et des suggestions `@`, Mentions en texte sans lien. Une Fiche supprimée emporte ses Relations. Sans Fusion, c'est ainsi qu'on supprime un doublon.

Le MJ a une Corbeille qui liste les Fiches, Notes et Relations supprimées (sorte, Type, qui a supprimé, quand), filtrable par sorte. Il y consulte un élément en lecture seule avant de le restaurer. Un élément restauré revient intact : même adresse, même Visibilité, historique complet, avec « supprimé par Tom » et « restauré par le MJ ». Une Fiche restaurée revient avec ses Relations (sauf celles supprimées pour elles-mêmes avant elle), et ses Mentions redeviennent des liens. La Corbeille signale qu'une Relation dont l'autre extrémité est dans la Corbeille ne peut se restaurer qu'après cette Fiche. Pour l'historique, un élément supprimé garde sa dernière Visibilité connue.

Source : spec, stories 114 à 120 ; ticket wayfinder 15.

**Blocked by:** 10, 15

**Status:** ready-for-agent

- [ ] Supprimer après confirmation ; « Annuler » pendant quelques secondes
- [ ] Tests de fuite pour un Membre non MJ : page, listes, compteurs, recherche, suggestions `@`, Mentions, Notes qui la mentionnent
- [ ] Une Fiche supprimée emporte ses Relations et les ramène à sa restauration
- [ ] Corbeille réservée au MJ (404 pour les autres), filtrable par sorte, consultation en lecture seule
- [ ] Restauration intacte avec les deux Versions « supprimé par » et « restauré par »
- [ ] Avertissement pour une Relation dont l'autre extrémité est dans la Corbeille
- [ ] Les Mentions d'une Fiche restaurée redeviennent des liens
