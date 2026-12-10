# Entremondes

Outil de worldbuilding pour un groupe de jeu de rôle : on y consigne les personnages, lieux et autres éléments d'un univers, les liens entre eux, et les notes de partie, chacun choisissant qui peut voir ce qu'il écrit.

Chaque terme donne son équivalent anglais, à employer tel quel dans le code.

## Langage

### Mondes et personnes

**Monde** (_World_) :
Un univers de jeu partagé par un groupe de **Membres** ; il contient ses propres **Fiches**, **Notes** et **Relations**.
_À éviter_ : campagne, univers, projet

**Membre** (_Member_) :
Une personne qui a accès à un **Monde**, où elle est connue sous un **Nom de Membre**.
_À éviter_ : joueur, utilisateur, compte

**Membre retiré** (_Removed member_) :
Un ancien **Membre** qu'un **MJ** a retiré de son **Monde** : il n'y a plus aucun accès, mais il reste l'**Auteur** de ce qu'il a créé et son nom demeure dans l'historique.
_À éviter_ : membre supprimé, banni, exclu

**Nom de Membre** (_Member name_) :
Le nom, propre à un **Monde** et unique dans ce **Monde**, qu'un **Membre** choisit en le rejoignant et peut changer à tout moment ; ce n'est pas une **Fiche**.
_À éviter_ : pseudo, nom de personnage

**Couleur du Monde** (_World color_) :
La teinte qu'un **Membre** choisit, pour lui seul, parmi une palette fixe, afin de reconnaître un **Monde** d'un coup d'œil ; les autres **Membres** ne la voient pas et choisissent la leur.
_À éviter_ : thème, couleur du groupe

**Invitation** (_Invite_) :
Le lien qu'un **MJ** partage pour qu'une personne devienne **Membre** de son **Monde** ; le **MJ** peut le remplacer par un nouveau, et l'ancien cesse alors de fonctionner.
_À éviter_ : code, accès

**MJ** (_Game Master_) :
Un **Membre** d'un **Monde** qui voit tout son contenu, quelle que soit la **Visibilité** ; un **Monde** a toujours au moins un **MJ**, qui peut en nommer d'autres ou céder sa place.
_À éviter_ : maître du jeu, admin, conteur

### Contenu

**Fiche** (_Entry_) :
Un élément nommé d'un **Monde** (un personnage, un lieu, une faction…), décrit par son propre texte et classé par un **Type**.
_À éviter_ : entrée, entité, page, article

**Type** (_Kind_) :
La catégorie d'une **Fiche** (Personnage, Lieu, Faction, Objet, Événement…) ou d'une **Note** (Séance, Théorie, Réflexion perso, Autre…), choisie dans une liste de départ que le **Monde** peut enrichir ; les **Fiches** et les **Notes** ont chacune leur propre liste, et chacune n'a qu'un seul **Type**. Le **Type** d'une **Note** dit la nature du texte, jamais qui peut la voir : c'est le rôle de la **Visibilité**.
_À éviter_ : catégorie, classe, étiquette

**Alias** (_Alias_) :
Un autre nom sous lequel une **Fiche** est connue (« le Forgeron » pour Bren).
_À éviter_ : surnom, synonyme

**Illustration** (_Illustration_) :
L'image facultative d'une **Fiche** (portrait d'un personnage, vue d'un lieu), qui partage sa **Visibilité**.
_À éviter_ : image, avatar, photo

**Note** (_Note_) :
Un document libre d'un **Monde**, classé par un **Type** (compte rendu de séance, théorie…), qui n'est pas consacré à une seule **Fiche** mais en **mentionne** plusieurs.
_À éviter_ : article, journal, entrée

**Mention** (_Mention_) :
Un renvoi vers une **Fiche** écrit dans un texte (`@Bren`).
_À éviter_ : lien, tag, référence

**Relation** (_Relation_) :
Un lien orienté entre deux **Fiches**, porté par un libellé libre (« sœur de ») et éventuellement un libellé inverse (« frère de »).
_À éviter_ : lien, connexion, association

**Frise** (_Timeline_) :
La chronologie d'un **Monde**, unique pour ce **Monde**, où figurent dans l'ordre de son histoire les **Fiches** qu'on y a placées, au fil de ce que le groupe découvre.
_À éviter_ : chronologie, ligne du temps, calendrier

**Datation** (_Dating_) :
La place d'une **Fiche** sur la **Frise** : une date du **Monde** ou une période entre deux dates, chacune avec une année, un mois et un jour facultatifs, et éventuellement approximative (« vers 250 ») ; elle fait partie de la **Fiche** et en partage la **Visibilité**. Seule une **Fiche** de Type « Personnage » ou « Événement » peut en avoir une. Une **Fiche** sans **Datation** n'est pas sur la **Frise**. À ne pas confondre avec la date réelle d'une séance ou d'une **Version**.
_À éviter_ : date, époque, moment

**Date en cours** (_Current date_) :
Le moment où en est l'histoire du **Monde** dans l'aventure, que le **MJ** avance au fil des séances et que la **Frise** marque « Aujourd'hui ».
_À éviter_ : présent, date du jour, année actuelle

**Fusion** (_Merge_) :
La réunion, par un **MJ**, de deux **Fiches** qui désignent la même chose en une seule : la **Fiche gardée** reçoit le contenu de la **Fiche absorbée**, qui disparaît ; une **Fusion** ne rend jamais visible à quelqu'un ce qu'il ne voyait pas.
_À éviter_ : dédoublonnage

**Fiche gardée** / **Fiche absorbée** (_Kept entry_ / _Absorbed entry_) :
Dans une **Fusion**, la **Fiche** qui reste, avec son nom, son **Type**, son **Auteur** et sa **Visibilité**, et celle qui disparaît en lui apportant son contenu.
_À éviter_ : fiche principale, doublon, source, cible

**Conflit** (_Conflict_) :
Ce qui arrive quand un **Membre** enregistre une **Fiche**, une **Note** ou une **Relation** dont une partie qu'il voit a été modifiée par quelqu'un d'autre depuis qu'il l'a ouverte ; rien n'est écrasé sans qu'il l'ait choisi. Un changement dans un **Passage restreint** qu'il ne voit pas n'est jamais un **Conflit** pour lui.
_À éviter_ : collision, fusion (réservé à la **Fusion** de **Fiches**)

**Version** (_Revision_) :
L'état d'une **Fiche**, d'une **Note** ou d'une **Relation** tel qu'un enregistrement l'a fixé ; chaque enregistrement en crée une, et l'on peut restaurer une ancienne **Version**.
_À éviter_ : révision, sauvegarde, instantané

**Corbeille** (_Trash_) :
Les **Fiches**, **Notes** et **Relations** supprimées d'un **Monde**, que seul le **MJ** voit et d'où il peut les restaurer intactes.
_À éviter_ : archive, poubelle

### Visibilité

**Visibilité** (_Visibility_) :
Qui peut voir une **Fiche**, une **Note**, une **Relation** ou un passage d'un texte : l'**Auteur** et le **MJ**, des **Membres** choisis (dont toujours l'**Auteur**) et le **MJ**, ou tout le **Monde**. Rien n'est jamais caché au **MJ**. Tout **Membre** qui voit quelque chose peut en changer la **Visibilité**, sans jamais en exclure l'**Auteur**.
_À éviter_ : droits, permissions, partage

**Auteur** (_Author_) :
Le **Membre** qui a créé une **Fiche**, une **Note**, une **Relation** ou un **Passage restreint** ; les niveaux de **Visibilité** sont relatifs à lui, et il voit toujours ce qu'il a créé.
_À éviter_ : propriétaire, créateur

**Passage restreint** (_Restricted passage_) :
Un ou plusieurs paragraphes entiers d'un texte (de **Fiche** ou de **Note**) dotés de leur propre **Visibilité**, jamais plus large que celle du texte qui les contient ; pour qui ne peut pas le voir, il ne laisse aucune trace.
_À éviter_ : secret, spoiler, bloc caché
