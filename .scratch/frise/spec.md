# Frise

Status: resolved

Source : la séance de questions du 2026-12-09, le [glossaire](../../GLOSSARY.md) (**Frise**, **Datation**, **Date en cours**) et l'[ADR 0006](../../docs/adr/0006-la-frise-est-faite-de-fiches-datees.md). Dans le code, on emploie l'équivalent anglais que donne le glossaire (_Timeline_, _Dating_, _Current date_).

## Pourquoi

L'histoire du Monde s'étend sur plusieurs siècles, et le groupe la découvre petit à petit pendant l'aventure. Il faut un endroit où ranger dans l'ordre ce qu'on apprend : « la Chute de Valmor, vers 250 », « la guerre des Cendres, 312 – 340 ». On veut aussi pouvoir regarder une époque de près.

## Décisions

### Modèle

- La Frise n'a pas d'objet à elle (ADR 0006). Un fait de la Frise est une **Fiche** qui a une **Datation**. Seules les Fiches de Type « Personnage » ou « Événement » peuvent en avoir une (casse ignorée, comme pour les noms de Type) ; les autres Types de départ et ceux qu'un Monde ajoute, non. Une Fiche sans Datation n'est pas sur la Frise.
  - Le formulaire (création et modification, sur ordinateur) ne montre le champ Datation que tant que le Type choisi est datable ; avec « Nouveau Type… », il ne le montre pas.
  - La porte l'applique : une Fiche enregistrée avec un Type non datable n'a pas de Datation. Si elle en avait une (son Type passe de Personnage à Lieu), la nouvelle Version n'en a plus ; l'historique garde l'ancienne, comme tout changement. « Corriger » sur téléphone suit la même règle.
- Il y a une seule Frise par Monde.
- La Datation fait partie de la **Version** de la Fiche :
  - elle se règle dans le formulaire de la Fiche ;
  - elle est restaurée avec une ancienne Version ;
  - elle peut entrer en **Conflit** comme le nom ou le Type ;
  - l'historique montre ses changements.
- Elle partage la **Visibilité** de la Fiche. Une Fiche que je ne vois pas est absente de ma Frise, sans aucune trace : pas dans la liste, pas dans les compteurs, et rien ne la trahit dans l'ordre manuel.
- Pour garder une date secrète, on l'écrit dans un **Passage restreint** et on ne date la Fiche que lorsque le groupe la découvre.
- Une Fiche mise à la **Corbeille** quitte la Frise. Restaurée, elle y revient avec sa Datation.
- Pour la **Fusion**, qui n'est pas encore construite :
  - la Fiche gardée garde sa Datation ;
  - si elle n'en a pas, elle prend celle de la Fiche absorbée ;
  - si les deux en ont une, celle de la Fiche absorbée reste dans l'historique de cette Fiche.

### Datation

- Une Datation a trois formes :
  - un **instant** : « 3 mai 312 » ;
  - une **période** : « 312 – 340 » ;
  - une **période en cours** : « depuis 312 ».
- Chaque borne (le début, et la fin pour une période) se compose ainsi :
  - une **année** obligatoire, un entier qui peut être négatif ou nul ;
  - un **mois** facultatif ;
  - un **jour** facultatif, jamais sans mois ;
  - une case **« vers »** (approximatif).
- On utilise le calendrier réel (janvier à décembre), sans années bissextiles : le 29 février est toujours permis.
- Le formulaire refuse :
  - une année absente ou qui n'est pas un entier ;
  - un jour sans mois ;
  - un jour qui n'existe pas dans le mois (31 avril) ;
  - une fin antérieure au début.

  On compare les bornes au rang où elles se rangent (voir « Ordre »). La fin peut tomber au même rang que le début (« mai 312 – mai 312 »).
- Pas de durée libre en texte : un siège de trois mois s'écrit « mai 312 – juillet 312 ».
- Un fait dont on ignore la date reçoit une date approximative, ou reste hors de la Frise.

### Affichage d'une date

- Les formats : « 3 mai 312 », « mai 312 », « 312 », « vers 250 ».
  - Une période : « 312 – 340 », « vers 250 – 3 mai 312 ».
  - Une période en cours : « depuis 312 ».
- Les **libellés d'ère** sont facultatifs et réglés par le MJ (voir « Réglages du MJ »). Il y en a deux, un pour les années ≥ 0 et un pour les années < 0 :
  - avec des libellés : « 312 ap. C. », « 120 av. C. » (la valeur absolue, suivie du libellé) ;
  - sans libellé : « 312 », « -120 » ;
  - si un seul libellé est réglé, l'autre côté s'affiche comme sans libellé.
- Ces règles valent partout où une Datation s'affiche : la Frise, la page de la Fiche, l'historique et le formulaire (aperçu).

### Ordre

- On trie par la borne de début :
  - par année ;
  - puis, dans l'année, l'année seule vient **en tête de son année** ;
  - puis par mois, le mois seul venant **en tête de son mois** ;
  - puis par jour.
- Le « vers » ne change pas le rang.
- Deux faits sont **au même rang** quand leurs débuts ont la même année, le même mois (ou aucun) et le même jour (ou aucun). Entre eux, c'est l'**ordre manuel** qui décide, puis, à défaut, l'ordre dans lequel ils ont reçu ce rang.
- L'ordre manuel :
  - sur ordinateur, des flèches « monter / descendre » sur la Frise déplacent un fait parmi les faits **visibles** de même rang ;
  - c'est enregistré tout de suite, sans formulaire ;
  - ça ne crée **pas de Version** et ne cause **jamais de Conflit** (comme les Relations) ;
  - les faits qu'on ne voit pas gardent leur place relative, et rien ne les trahit ;
  - un fait qui reçoit un nouveau rang se range après ceux qui l'occupent déjà.
- Une période apparaît **une seule fois**, à son début. On ne trace pas de barre et on ne répète pas de ligne à la fin.

### La page Frise

- Adresse : `/mondes/<worldId>/frise`.
- C'est une liste verticale, de la plus ancienne date en haut à la plus récente.
- En haut, sur ordinateur, un bouton « Nouvel Événement » ouvre le formulaire de Fiche avec le Type « Événement » déjà choisi (ajouté le 2026-12-10).
- Chaque ligne porte la date ou la période, le nom de la Fiche (un lien vers elle) et son Type. Pas d'Illustration ni d'extrait.
- Pas de repères de siècle ni de liste des siècles : une seule liste continue (décidé le 2026-12-10, après essai). Le filtre de période sert à regarder une époque de près.
- Le **filtre de période**, en années seulement, a sa propre adresse : `?de=<année>&a=<année>`, chaque borne facultative.
  - Un fait y figure si sa Datation recoupe l'intervalle.
  - Une période en cours recoupe tout ce qui commence après son début.
  - Le « vers » ne change rien au filtre.
- La **Date en cours**, si elle est réglée, apparaît à son rang comme une ligne « Aujourd'hui · 12 mai 612 », après les faits du même rang.
- Une Frise vide (ou un filtre vide) affiche un message qui explique comment dater une Fiche.
- La page d'une Fiche datée montre sa Datation sous le nom, avec un lien vers ce fait sur la Frise (ancre).

### Réglages du MJ

- Le **MJ** seul règle, pour le Monde :
  - les deux libellés d'ère ;
  - la **Date en cours** : année obligatoire, mois et jour facultatifs, sans « vers ». On peut l'effacer.
- Ces réglages s'ouvrent depuis la page Frise et ne sont montrés qu'au MJ.
- Ce sont des réglages du Monde, comme l'Invitation : pas de Version.

### Accès

- Sur ordinateur, un lien « Frise » dans la navigation du Monde, après « Notes ».
- Sur téléphone :
  - un raccourci « Frise » sur l'accueil du Monde, avec ceux par Type et celui des Notes ;
  - on y consulte seulement, sans flèches d'ordre, sans réglages et sans modifier une Datation (récit 97 de la première version) ;
  - le formulaire « Corriger » ne touche pas la Datation.
- La recherche ne trouve pas les faits par leur date : c'est le filtre de période qui sert à ça.

### Vocabulaire dans le code

- « Frise » est désormais un terme du domaine. Le code appelle encore « frise » / `.timeline` la liste des Notes par date (la page Notes, les « Notes qui la mentionnent » sur une Fiche). Renomme ces classes et commentaires (par exemple `.notes-by-date`) pour qu'il n'y ait qu'une `timeline` dans le code.

## Hors champ

- Une frise graphique à l'échelle, avec ou sans zoom. On y reviendra si le besoin se confirme.
- Un calendrier propre au Monde (noms de mois, nombre de jours), plusieurs ères, les jours de la semaine, les années bissextiles.
- Les faits sans date placés à la main sur la Frise.
- Une Datation avec sa propre Visibilité.
- Plusieurs Frises par Monde, et le filtre de la Frise par Type ou par Mention.
- Trouver un fait par sa date dans la recherche.
