# Découper la première version

Type: grilling
Status: resolved
Blocked by:

## Question

Parmi tout ce qui est décidé dans [la carte](../map.md), qu'est-ce qui entre vraiment dans la **première version utilisable**, celle avec laquelle le groupe peut jouer, et qu'est-ce qui attend une version suivante ? La pile ([Choisir la pile technique](05-choisir-la-pile-technique.md)) et la Visibilité ([Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md)) étant tranchées, le coût de chaque morceau est maintenant visible. À trancher, au moins :

- **Plusieurs Mondes** ou un seul Monde pour commencer (et donc : nommer d'autres MJ, céder la place de MJ, quitter un Monde, retirer un Membre).
- **Types** : liste de départ seulement, ou Types ajoutés par le Monde dès le début.
- **Historique** : versions consultables et restaurables, ou seulement enregistrées en attendant l'écran ; la **corbeille du MJ** (textes supprimés en douceur, Fiches absorbées).
- **Fusion** (voir [Ce que devient une Fiche fusionnée](09-ce-que-devient-une-fiche-fusionnee.md)) : dès la première version, ou plus tard puisque les doublons restent lisibles.
- **Visibilité** : les trois niveaux d'emblée, ou « Membres choisis » plus tard ; les passages restreints dès le début.
- **Conflits** (voir [Modifications simultanées d'une même Fiche](08-modifications-simultanees.md)) : écran complet, bandeau de présence, brouillon local.
- **Alias, Illustration, Relations avec libellé inverse, Notes** : tout, ou une partie.

Ce qui est repoussé va dans « Hors périmètre » de la carte ; les tickets qui en dépendent (notamment [Historique des modifications et corbeille du MJ](15-historique-et-corbeille.md) et [Retirer un Membre d'un Monde](16-depart-d-un-membre.md)) se resserrent ou se ferment en conséquence.

## Answer

Résolu le 2026-12-07 (grilling). Aucun terme nouveau, pas d'ADR : c'est un découpage, facile à revenir dessus.

**Entre dans la première version**

- **Mondes** : plusieurs Mondes (création, liste de mes Mondes), mais un seul MJ par Monde, son créateur ; ni nomination d'autres MJ ni cession. Le vrai Monde du groupe sera créé par le MJ du jeu (pas par le développeur) : le développeur crée un Monde de test, en donne l'Invitation au MJ pour lui ouvrir un compte, et le MJ crée le vrai Monde, où le développeur entre comme simple Membre. Si le MJ perd son accès, on répare à la main dans la base.
- **Retrait d'un Membre** par le MJ (seul cas de départ en première version).
- **Types** : liste de départ, plus ajout de Types par le Monde.
- **Visibilité** : les trois niveaux, les Passages restreints, modifiable par quiconque voit.
- **Historique** : une version à chaque enregistrement ; écran pour lister (qui, quand), consulter et restaurer une version.
- **Corbeille du MJ** : liste des éléments supprimés en douceur et restauration.
- **Conflits** : détection à l'enregistrement, écran « reprendre / garder la mienne », brouillon local.
- **Contenu** : Notes, Alias, Illustration, Relations avec libellé inverse.
- **Recherche globale** et **consultation sur téléphone** (lecture, pas d'écriture confortable).
- **Parcourir un Monde** : une liste des Fiches filtrable par Type et triée par nom, une liste des Notes triée par date ; chacune ne montre que ce que le lecteur voit.
- **Doublons sans Fusion** : ils coexistent ; on supprime le doublon en douceur (il va dans la corbeille du MJ). Une Mention vers une Fiche supprimée s'affiche en texte sans lien, comme une Mention vers une Fiche invisible ; on la corrige à la main, jamais par redirection automatique.
- **Exploitation** : tout ce qu'a décidé [Exploiter Entremondes sur le PC](11-exploiter-entremondes-sur-le-pc.md) (sauvegardes quotidienne et avant mise à jour, webhook Discord, migrations vers l'avant).

**Repoussé (hors périmètre de la carte)**

- Nommer d'autres MJ, céder la place de MJ, quitter un Monde de soi-même, supprimer un Monde.
- Renommer ou supprimer un Type.
- Comparer deux versions dans l'historique.
- Vider la corbeille pour de bon.
- La Fusion ([Ce que devient une Fiche fusionnée](09-ce-que-devient-une-fiche-fusionnee.md) et l'ADR 0005 restent valables pour plus tard).
- Le bandeau de présence.

**À savoir, hors logiciel** : l'hébergeur a la base SQLite sur son disque et pourrait techniquement lire les secrets du MJ ; la Visibilité protège entre Membres, pas contre l'hébergeur. Le MJ doit le savoir.

**Conséquences** : [Historique des modifications et corbeille du MJ](15-historique-et-corbeille.md) et [Retirer un Membre d'un Monde](16-depart-d-un-membre.md) sont resserrés en conséquence.
