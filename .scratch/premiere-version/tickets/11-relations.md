# 11 : Relations

**What to build:** un Membre relie deux Fiches (de Types quelconques) par une Relation orientée, avec un libellé libre et un libellé inverse facultatif (« sœur de » / « frère de »). La Relation est enregistrée tout de suite, comme un objet à part (jamais en Conflit avec le texte de la Fiche), avec sa propre Visibilité et ses propres Versions. La page d'une Fiche montre ses Relations dans les deux sens, chacune avec le libellé qui convient au sens de lecture. Une Relation n'apparaît que si elle et ses deux extrémités sont visibles. On modifie son libellé, son libellé inverse et sa Visibilité, et on la supprime (suppression définitive de l'affichage ; la Corbeille arrive au ticket 16). Ses extrémités sont fixes : pour en changer, on la supprime et on la recrée.

Source : spec, stories 58 à 63.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Créer une Relation entre deux Fiches, avec libellé et libellé inverse facultatif
- [ ] Affichage dans les deux sens avec le bon libellé
- [ ] Visibilité propre à la Relation ; modifier libellés et Visibilité ; supprimer
- [ ] Tests de fuite : Relation invisible, extrémité invisible, pour un exclu, un Membre choisi, l'Auteur et le MJ
- [ ] Chaque enregistrement d'une Relation crée une Version
