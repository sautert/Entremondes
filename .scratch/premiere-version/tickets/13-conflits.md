# 13 : Conflits

**What to build:** deux Membres qui modifient la même Fiche, Note ou Relation ne s'écrasent jamais en silence. Chaque enregistrement porte la Version de départ. Si, depuis, quelqu'un a modifié un élément (nom, Alias, Type, Illustration, Visibilité, texte comme un seul élément ; titre pour une Note ; libellés pour une Relation) que le lecteur voit et qu'il a lui aussi modifié, l'enregistrement est refusé sans rien écraser. Des modifications concurrentes sur des éléments différents sont toutes gardées sans avertissement. Un changement dans un Passage restreint que le lecteur ne voit pas n'est jamais un Conflit pour lui.

L'écran de Conflit garde le brouillon intact à gauche et montre à droite la version de l'autre, filtrée pour le lecteur, avec ses différences par rapport à la version ouverte. « Reprendre » laisse intégrer puis réenregistrer ; « garder la mienne » réenregistre avec la Version courante comme base (la version de l'autre reste dans l'historique). Si le texte disparaît pendant qu'on écrit (supprimé ou devenu invisible), on garde son texte dans l'éditeur avec un message qui explique qu'on ne peut plus enregistrer ici, sans révéler qui y a accès.

Source : spec, stories 99 à 103, 105, 106 ; module 2 (comparaison élément par élément) ; ADR 0002 ; ticket wayfinder 08.

**Blocked by:** 07, 11

**Status:** ready-for-agent

- [ ] Conflit détecté élément par élément pour une Fiche, une Note et une Relation
- [ ] Éléments différents modifiés en même temps : tout est gardé
- [ ] Un changement dans un passage invisible n'est jamais un Conflit
- [ ] Test de fuite de l'écran de Conflit (la version de l'autre est filtrée)
- [ ] « Reprendre » et « garder la mienne »
- [ ] Texte disparu pendant l'écriture : message sans révélation, texte gardé
- [ ] Parcours Playwright à deux onglets
