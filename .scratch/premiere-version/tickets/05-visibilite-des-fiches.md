# 05 : Visibilité des Fiches

**What to build:** chaque Fiche a une Visibilité à trois niveaux : « moi et le MJ », « Membres choisis et le MJ », « tout le Monde » (par défaut). Le niveau s'affiche par rapport à l'Auteur (« Tom et le MJ », jamais « moi seul »). Tout Membre qui voit une Fiche peut changer sa Visibilité, sans jamais en exclure l'Auteur, et il est averti (« tu ne le verras plus ») avant de s'exclure lui-même. Le MJ voit tout. Une Fiche invisible donne exactement la même 404 qu'une adresse inexistante, et toute écriture qui la touche reçoit la même réponse « introuvable ». La liste des Fiches et ses compteurs ne montrent que ce que le lecteur voit. On peut créer une Fiche du même nom qu'une Fiche invisible sans aucun signal.

La règle de Visibilité est pure et sert à tous les tickets suivants ; elle prévoit déjà l'état « retiré » (sans effet visible avant le ticket 17).

Source : spec, stories 37, 39, 45, 47, 64 à 69 ; modules 1 et 3 ; ADR 0001 et 0004 ; ticket wayfinder 07.

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [x] Les trois niveaux, avec choix des Membres, s'appliquent à une Fiche ; défaut « tout le Monde »
- [x] L'affichage est relatif à l'Auteur
- [x] Impossible d'exclure l'Auteur ; avertissement avant de s'exclure soi-même
- [x] Le MJ voit toute Fiche
- [x] Tests de fuite (page de Fiche, liste et compteurs) pour un exclu, un Membre choisi, l'Auteur et le MJ
- [x] « Invisible » et « inexistant » donnent la même réponse, en lecture comme en écriture
- [x] Créer une Fiche homonyme d'une Fiche invisible ne signale rien

## Comments

- La Visibilité est portée par la Version (`entry_revision.visibility`, `chosen_member_ids`) : la changer, c'est enregistrer la Fiche, depuis son formulaire. Un enregistrement qui n'envoie pas de Visibilité garde celle de la Fiche.
- Les Membres choisis sont gardés sans l'Auteur, toujours inclus par la règle ; le formulaire ne propose ni l'Auteur (case cochée, grisée) ni le MJ, qui voit tout.
- Quand l'Auteur est le MJ, il se confond avec « le MJ » : « le MJ seul » (jamais « moi et le MJ » pour le MJ), « Tom, Léa et le MJ ».
- L'avertissement « tu ne le verras plus » est une case à cocher obligatoire qui apparaît dès que le choix exclut le Membre qui enregistre ; la porte refuse aussi l'enregistrement non confirmé (`self-exclusion-unconfirmed`). Après s'être exclu, on arrive sur la liste des Fiches.
- Les compteurs de la liste sont ceux du filtre par Type (« Lieu (3) ») ; un Type sans Fiche visible compte 0.
- L'état « retiré » est prévu par la règle (`Reader.removed`), mais la porte ne lit aujourd'hui que des Membres actifs : il prendra effet au ticket 17.
