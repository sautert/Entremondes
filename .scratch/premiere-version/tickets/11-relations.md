# 11 : Relations

**What to build:** un Membre relie deux Fiches (de Types quelconques) par une Relation orientée, avec un libellé libre et un libellé inverse facultatif (« sœur de » / « frère de »). La Relation est enregistrée tout de suite, comme un objet à part (jamais en Conflit avec le texte de la Fiche), avec sa propre Visibilité et ses propres Versions. La page d'une Fiche montre ses Relations dans les deux sens, chacune avec le libellé qui convient au sens de lecture. Une Relation n'apparaît que si elle et ses deux extrémités sont visibles. On modifie son libellé, son libellé inverse et sa Visibilité, et on la supprime (suppression définitive de l'affichage ; la Corbeille arrive au ticket 16). Ses extrémités sont fixes : pour en changer, on la supprime et on la recrée.

Source : spec, stories 58 à 63.

**Blocked by:** 05

**Status:** ready-for-agent

- [x] Créer une Relation entre deux Fiches, avec libellé et libellé inverse facultatif
- [x] Affichage dans les deux sens avec le bon libellé
- [x] Visibilité propre à la Relation ; modifier libellés et Visibilité ; supprimer
- [x] Tests de fuite : Relation invisible, extrémité invisible, pour un exclu, un Membre choisi, l'Auteur et le MJ
- [x] Chaque enregistrement d'une Relation crée une Version

## Comments

- Une Relation se crée depuis la page d'une Fiche (« Relier à une autre Fiche ») : elle part de cette Fiche, l'autre se choisit dans une liste des Fiches visibles, groupées par Type. Pour l'orienter dans l'autre sens, on la crée depuis l'autre Fiche.
- Sans libellé inverse, une Relation vue depuis son arrivée garde son libellé et se lit en phrase complète : « Alia sœur de Bren » sur la page de Bren.
- Une Relation d'une Fiche vers elle-même est refusée (`relation-same-entry`).
- Créer, enregistrer ou supprimer une Relation exige d'en voir les deux extrémités (et la Relation elle-même) ; sinon, « introuvable », comme pour une Relation inexistante.
- La suppression est douce (`relation.deleted_at`, `deleted_by_id`), sans Version : le ticket 16 y branchera la Corbeille et la Version « suppression ».
- On modifie ou supprime une Relation sur sa page `/mondes/…/relations/<id>/modifier`, ouverte par « Modifier » sur la page de la Fiche, où l'on revient ensuite.
- Laissé aux tickets suivants (relevé à la revue) : le test de fuite pour un Membre retiré (ticket 17, le retrait n'existe pas encore) ; la Version de départ envoyée par le formulaire, pour le Conflit (ticket 13) ; la Version « suppression » (ticket 16) ; l'historique d'une Relation depuis son menu sur la page de la Fiche, à concilier avec la page « Modifier » (ticket 15).
