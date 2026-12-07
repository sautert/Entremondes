# 05 : Visibilité des Fiches

**What to build:** chaque Fiche a une Visibilité à trois niveaux : « moi et le MJ », « Membres choisis et le MJ », « tout le Monde » (par défaut). Le niveau s'affiche par rapport à l'Auteur (« Tom et le MJ », jamais « moi seul »). Tout Membre qui voit une Fiche peut changer sa Visibilité, sans jamais en exclure l'Auteur, et il est averti (« tu ne le verras plus ») avant de s'exclure lui-même. Le MJ voit tout. Une Fiche invisible donne exactement la même 404 qu'une adresse inexistante, et toute écriture qui la touche reçoit la même réponse « introuvable ». La liste des Fiches et ses compteurs ne montrent que ce que le lecteur voit. On peut créer une Fiche du même nom qu'une Fiche invisible sans aucun signal.

La règle de Visibilité est pure et sert à tous les tickets suivants ; elle prévoit déjà l'état « retiré » (sans effet visible avant le ticket 17).

Source : spec, stories 37, 39, 45, 47, 64 à 69 ; modules 1 et 3 ; ADR 0001 et 0004 ; ticket wayfinder 07.

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [ ] Les trois niveaux, avec choix des Membres, s'appliquent à une Fiche ; défaut « tout le Monde »
- [ ] L'affichage est relatif à l'Auteur
- [ ] Impossible d'exclure l'Auteur ; avertissement avant de s'exclure soi-même
- [ ] Le MJ voit toute Fiche
- [ ] Tests de fuite (page de Fiche, liste et compteurs) pour un exclu, un Membre choisi, l'Auteur et le MJ
- [ ] « Invisible » et « inexistant » donnent la même réponse, en lecture comme en écriture
- [ ] Créer une Fiche homonyme d'une Fiche invisible ne signale rien
