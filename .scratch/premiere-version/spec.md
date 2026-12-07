# Spec : Entremondes, première version

Status: ready-for-agent

Source : la carte [map.md](map.md) et ses tickets résolus 01 à 16, le [glossaire](../../GLOSSARY.md) et les ADR 0001 à 0005. Le vocabulaire est celui du glossaire. Dans le code, on emploie l'équivalent anglais que donne le glossaire.

## Problem Statement

Le groupe joue à un jeu de rôle sur Discord. Ce qu'il sait de son univers (personnages, lieux, factions, comptes rendus de séance, théories) est dispersé dans d'anciennes notes HTML, des messages Discord et la mémoire de chacun. Pendant une séance, retrouver « qui est le Forgeron, déjà ? » prend trop de temps. Entre les séances, personne ne sait où écrire ce qu'il a appris.

Surtout, chacun sait des choses que les autres ne savent pas. Le MJ a ses secrets. Léa sait que Bren est son frère, mais Tom l'ignore. Un joueur prépare un plan qu'il ne veut montrer qu'au MJ. Les outils de notes partagées sont du tout ou rien : soit tout le monde voit tout, soit chacun garde ses notes à part, et l'on perd le savoir commun.

Il n'y a ni serveur ni budget. Le développeur est seul, avec des agents, et n'a pas d'échéance.

## Solution

Entremondes est un outil de worldbuilding web, façon wiki. Chaque **Monde** a ses **Membres**, entrés par une **Invitation** et connectés par Discord. On y écrit des **Fiches** (classées par **Type**, avec **Alias** et **Illustration**), des **Notes** qui **mentionnent** des Fiches (`@Bren`) et des **Relations** orientées entre Fiches.

Chaque Fiche, Note, Relation, et chaque **Passage restreint** d'un texte a sa **Visibilité** : l'Auteur et le MJ, des Membres choisis et le MJ, ou tout le Monde. Rien n'est caché au **MJ**. Ce qu'un Membre ne voit pas ne laisse **aucune trace** pour lui, ni à l'écran, ni dans les données reçues par son navigateur, ni dans la recherche, ni dans les compteurs, ni dans l'historique. C'est le serveur qui l'applique, par une seule porte.

Tout Membre qui voit quelque chose peut le modifier. Chaque enregistrement crée une **Version** qu'on peut restaurer. Deux personnes qui modifient le même texte ne s'écrasent jamais en silence : un **Conflit** est signalé à l'enregistrement. Ce qui est supprimé va dans la **Corbeille** du MJ.

On écrit sur ordinateur. Sur téléphone, pendant la séance, on cherche, on consulte et on corrige. L'application tourne sur le PC du développeur, sous WSL, exposée au groupe par Tailscale Funnel, avec une sauvegarde quotidienne.

## User Stories

### Connexion et entrée dans un Monde

1. En tant que toute première personne à se connecter (le développeur), je veux pouvoir ouvrir un compte sans Invitation, afin de démarrer Entremondes sans rôle d'administrateur.
2. En tant que personne invitée, je veux me connecter avec mon compte Discord, afin de ne pas créer de mot de passe de plus.
3. En tant que personne sans Invitation, je veux que la connexion Discord me refuse l'ouverture d'un compte, afin qu'Entremondes reste réservé au groupe.
4. En tant que personne invitée, je veux qu'ouvrir le lien d'Invitation puis me connecter me fasse entrer directement dans le Monde, sans attendre une validation du MJ.
5. En tant que Membre déjà présent, je veux qu'ouvrir de nouveau l'Invitation m'amène simplement sur le Monde, sans erreur ni doublon.
6. En tant que personne qui rejoint un Monde, je veux choisir mon Nom de Membre, prérempli avec mon nom Discord, afin d'être reconnu sous le nom que le groupe utilise.
7. En tant que Membre, je veux qu'on refuse un Nom de Membre déjà pris dans ce Monde, sans tenir compte des majuscules, afin que personne ne soit confondu avec un autre.
8. En tant que Membre, je veux changer mon Nom de Membre quand je le souhaite, afin de suivre l'évolution du groupe.
9. En tant que Membre, je veux que mon nom d'affichage et mon avatar Discord soient repris à chaque connexion, afin de n'avoir rien à mettre à jour dans Entremondes.
10. En tant que Membre, je veux rester connecté d'une visite à l'autre, afin de ne pas me reconnecter à chaque séance.
11. En tant que Membre, je veux pouvoir me déconnecter, afin de laisser un appareil partagé.
12. En tant que développeur, je veux une connexion de test avec des Membres fictifs, active seulement en local, afin d'essayer la Visibilité à plusieurs sans comptes Discord.
13. En tant que développeur, je veux que la connexion de test soit impossible en production, même par erreur de configuration courante, afin que personne ne puisse se faire passer pour un autre.

### Mondes, MJ et Membres

14. En tant que personne connectée, je veux créer un Monde, afin d'en devenir le MJ.
15. En tant que personne connectée, je veux voir la liste de mes Mondes et passer de l'un à l'autre, afin de jouer dans plusieurs univers.
16. En tant que MJ, je veux voir et copier l'Invitation de mon Monde, afin de la partager dans le salon Discord.
17. En tant que MJ, je veux remplacer l'Invitation par un nouveau lien, afin que l'ancien cesse de fonctionner s'il a circulé trop loin.
18. En tant que Membre qui n'est pas MJ, je ne veux jamais voir l'Invitation, afin que seul le MJ décide qui entre.
19. En tant que Membre, je veux voir la liste des Membres du Monde, avec leur Nom de Membre, leur nom et leur avatar Discord, afin de savoir qui est qui.
20. En tant que MJ, je veux retirer un Membre depuis sa ligne dans la liste des Membres, après une confirmation qui rappelle que ses contenus restent et qu'il ne verra plus rien.
21. En tant que MJ, je ne veux pas pouvoir me retirer moi-même, afin qu'un Monde garde toujours son MJ.
22. En tant que Membre retiré, je veux que le Monde devienne pour moi une page 404 dès ma requête suivante, même dans un onglet déjà ouvert, et qu'il quitte ma liste de Mondes.
23. En tant que Membre retiré, je veux qu'un enregistrement en cours soit refusé, afin que je ne puisse plus rien écrire dans ce Monde.
24. En tant que Membre retiré, je veux que mes brouillons locaux de ce Monde soient effacés dès que l'application constate le retrait.
25. En tant que Membre retiré, je veux que l'Invitation me montre la même page qu'un lien invalide, afin que le MJ n'ait pas à la remplacer après un retrait.
26. En tant que MJ, je veux voir les Membres retirés dans une section repliée de la liste des Membres, et pouvoir les réintégrer, afin de réparer un retrait.
27. En tant que Membre réintégré, je veux retrouver exactement ce que je voyais avant : même identité, mêmes listes de Membres choisis, même Nom de Membre.
28. En tant que Membre, je veux que le nom d'un Membre retiré reste affiché partout avec « (retiré) » (historique, Auteur, Visibilité), afin que l'histoire du Monde reste lisible.
29. En tant que Membre, je veux qu'aucun nouveau Membre ne puisse prendre le Nom de Membre d'un Membre retiré, afin qu'il n'y ait pas de confusion dans l'historique.
30. En tant que MJ, je veux que les contenus d'un Membre retiré restent tels quels et modifiables façon wiki, afin de ne rien perdre de ce qu'il a apporté.
31. En tant que MJ, je veux que les contenus « l'Auteur et le MJ » d'un Membre retiré gardent cette Visibilité (seul le MJ les voit désormais), avec l'affichage « Léa (retirée) et le MJ », et pouvoir les élargir comme toute Visibilité.
32. En tant que Membre, je veux qu'un Membre retiré reste affiché « (retiré) » dans les listes de Membres choisis qui le citent, sans effet tant qu'il est retiré, et que le choix des Membres d'une Visibilité ne le propose jamais.

### Types et parcours d'un Monde

33. En tant que Membre, je veux choisir le Type d'une Fiche dans une liste de départ (Personnage, Lieu, Faction, Objet, Événement…), afin de classer ce que j'écris.
34. En tant que Membre, je veux ajouter un Type au Monde, afin de classer ce que la liste de départ ne prévoit pas.
35. En tant que Membre, je veux parcourir la liste des Fiches filtrée par Type et triée par nom, afin de retrouver une Fiche sans connaître son nom exact.
36. En tant que Membre, je veux parcourir la liste des Notes triée par date, afin de relire les comptes rendus de séance dans l'ordre.
37. En tant que Membre, je veux que ces listes et leurs compteurs ne montrent que ce que je vois, afin que rien ne trahisse l'existence d'un secret.

### Fiches

38. En tant que Membre, je veux créer une Fiche avec un nom, un Type, des Alias, un texte et une Visibilité, afin de consigner un élément du Monde.
39. En tant que Membre, je veux que la Visibilité par défaut soit « tout le Monde », afin que le savoir commun reste le cas normal.
40. En tant que Membre, je veux ajouter, modifier et retirer des Alias, afin que « le Forgeron » mène à Bren.
41. En tant que Membre, je veux donner une Illustration à une Fiche, réduite automatiquement à l'envoi, afin qu'elle se charge vite même sur téléphone.
42. En tant que Membre, je veux que l'Illustration partage la Visibilité de sa Fiche, afin qu'un portrait ne trahisse pas une Fiche secrète.
43. En tant que Membre, je veux voir sur la page d'une Fiche son texte, ses Alias, son Illustration, ses Relations dans les deux sens et les Notes qui la mentionnent.
44. En tant que Membre, je veux modifier toute Fiche que je vois, façon wiki, afin que le groupe tienne le Monde à jour ensemble.
45. En tant que Membre, je veux qu'une Fiche que je ne vois pas, ou que je n'ai pas le droit de voir, me donne la même page 404 qu'une adresse inexistante.
46. En tant que Membre, je veux que les adresses des Fiches, des Notes et des Illustrations ne laissent rien deviner (identifiants aléatoires).
47. En tant que Membre, je veux pouvoir créer une Fiche même si une Fiche du même nom existe déjà et m'est invisible, sans qu'on me le signale, afin que rien ne trahisse son existence.

### Notes et Mentions

48. En tant que Membre, je veux écrire une Note avec un titre, un texte et une Visibilité, afin de consigner un compte rendu de séance ou une théorie.
49. En tant que Membre, je veux mentionner une Fiche en tapant `@` puis quelques lettres de son nom ou d'un Alias, afin de la relier sans quitter mon texte.
50. En tant que Membre, je veux que les suggestions `@` montrent le nom, le Type et l'Alias qui a correspondu, afin de choisir la bonne Fiche.
51. En tant que Membre, je veux que la Mention insérée affiche le nom de la Fiche même si je l'ai trouvée par un Alias (`@forg` insère « Bren »).
52. En tant que Membre, je veux que les suggestions `@` ne proposent jamais une Fiche que je ne vois pas.
53. En tant que lecteur, je veux qu'une Mention vers une Fiche visible soit un lien affichant son nom actuel.
54. En tant que lecteur, je veux qu'une Mention vers une Fiche invisible ou supprimée s'affiche en texte sans lien, sous le nom figé au moment où elle a été écrite.
55. En tant que Membre, je veux voir sur la page d'une Fiche les Notes qui la mentionnent, en ne comptant que les Mentions placées dans des segments que je vois.
56. En tant que Membre, je veux que les Mentions écrites dans des Fiches fonctionnent comme celles des Notes, afin de relier aussi les Fiches entre elles par le texte.
57. En tant que Membre, je veux qu'écrire une Note qui mentionne une Fiche ne modifie jamais cette Fiche (ni Version, ni Conflit).

### Relations

58. En tant que Membre, je veux relier deux Fiches par une Relation orientée, avec un libellé libre et un libellé inverse facultatif, afin d'écrire « sœur de » / « frère de ».
59. En tant que Membre, je veux voir les Relations d'une Fiche dans les deux sens, chacune avec le libellé qui convient au sens de lecture.
60. En tant que Membre, je veux que la Relation soit enregistrée tout de suite, comme un objet à part, afin qu'elle n'entre jamais en Conflit avec le texte de la Fiche.
61. En tant que Membre, je veux donner sa propre Visibilité à une Relation, afin que le lien entre deux Fiches publiques reste secret.
62. En tant que Membre, je veux qu'une Relation n'apparaisse que si elle et ses deux extrémités me sont visibles.
63. En tant que Membre, je veux modifier le libellé, le libellé inverse et la Visibilité d'une Relation, et la supprimer ; pour en changer une extrémité, je la supprime et je la recrée.

### Visibilité et Passages restreints

64. En tant que Membre qui écrit, je veux choisir parmi trois niveaux : « moi et le MJ », « Membres choisis et le MJ », « tout le Monde ».
65. En tant que Membre qui écrit, je veux que le niveau le plus restreint s'affiche « moi et le MJ », jamais « moi seul », afin de savoir que le MJ voit tout.
66. En tant que lecteur, je veux voir ce niveau affiché par rapport à l'Auteur (« Tom et le MJ »), afin de savoir qui partage ce que je lis.
67. En tant que Membre, je veux changer la Visibilité de tout ce que je vois, sans jamais pouvoir en exclure l'Auteur.
68. En tant que Membre, je veux être averti (« tu ne le verras plus ») avant de m'exclure moi-même d'une Visibilité.
69. En tant que MJ, je veux voir tout le contenu du Monde quelle que soit sa Visibilité, afin de connaître les secrets des personnages pour mener la partie.
70. En tant que Membre qui écrit, je veux restreindre un ou plusieurs paragraphes entiers en sélectionnant le texte puis en cliquant sur « Restreindre » dans la bulle (ou par raccourci clavier, puis `1` à `4` pour les choix courants).
71. En tant que Membre qui écrit, je veux ouvrir un Passage restreint par une commande `/` en début de ligne (`/léa` + Entrée pour « Léa et le MJ »), et en sortir par Entrée sur une ligne vide en fin de passage, afin d'écrire un secret sans lâcher le clavier en pleine partie.
72. En tant que Membre, je veux qu'une étiquette (« 🔒 Léa et le MJ ») marque chaque Passage restreint que je vois, et serve à modifier ou lever la restriction.
73. En tant que Membre exclu d'un Passage restreint, je ne veux voir aucune trace de son existence, ni à l'écran, ni dans les données reçues par mon navigateur.
74. En tant que Membre exclu d'un passage, je veux pouvoir modifier le reste du texte et enregistrer sans jamais effacer ni déplacer en vrai ce passage que je ne vois pas.
75. En tant qu'Auteur d'un passage, je veux qu'il reste à sa place quand quelqu'un qui ne le voit pas enregistre le texte, ou, si le paragraphe qui le précédait a été effacé, qu'il vienne après le paragraphe le plus proche avant lui qui existe encore, ou en tête du texte.
76. En tant que Membre qui écrit, je veux qu'on ne me propose jamais un passage plus large que le texte qui le contient, et que les passages ne s'imbriquent pas.
77. En tant que Membre, je veux que restreindre un texte resserre en même temps ses passages plus larges (par intersection), avec une trace dans l'historique, et qu'élargir le texte n'élargisse jamais ses passages tout seuls.
78. En tant que Membre, je veux pouvoir supprimer un texte qui contient des passages que je ne vois pas, afin que le blocage ne trahisse pas leur existence.

### Recherche

79. En tant que Membre, je veux un champ de recherche toujours présent dans l'en-tête des pages d'un Monde, ouvert aussi par `/` ou Ctrl+K.
80. En tant que Membre, je veux que la recherche trouve les noms, les Alias, le texte des Fiches, et le titre et le texte des Notes.
81. En tant que Membre, je veux une recherche insensible aux majuscules et aux accents, où chaque mot tapé est cherché en préfixe (`forg` trouve « Forgeron ») et où tous les mots sont exigés.
82. En tant que Membre, je veux une liste déroulante d'environ 8 résultats pendant la frappe, à partir de 2 caractères et après une courte pause.
83. En tant que Membre, je veux qu'Entrée ouvre une page de résultats complète, avec sa propre adresse.
84. En tant que Membre, je veux les Fiches d'abord (trouvées par le nom, puis par un Alias, puis par le texte), puis les Notes, par pertinence dans chaque groupe.
85. En tant que Membre, je veux voir pour chaque Fiche trouvée son nom, son Type et l'Alias trouvé ou un extrait du paragraphe, mot surligné ; pour chaque Note, son titre, sa date et un extrait.
86. En tant que Membre, je veux le message « Rien trouvé pour « … » » quand rien ne correspond.
87. En tant que Membre exclu d'un passage, je ne veux jamais qu'un mot présent seulement dans ce passage fasse remonter un résultat, un extrait ou un compteur.
88. En tant que Membre, je veux que la recherche ignore les éléments supprimés et les anciennes Versions.
89. En tant que Membre, je veux que la recherche porte seulement sur le Monde courant.

### Téléphone

90. En tant que Membre sur téléphone, je veux que l'accueil d'un Monde soit un grand champ de recherche avec, dessous, les Fiches vues récemment et des raccourcis pour parcourir (par Type, Notes par date).
91. En tant que Membre sur téléphone, je veux un bouton rond de recherche en bas à droite de chaque page, qui ouvre la recherche en plein écran avec les Fiches vues récemment avant la frappe.
92. En tant que Membre sur téléphone, je veux changer de Monde en touchant son nom en haut, et revenir à l'écran précédent par une flèche.
93. En tant que Membre sur téléphone, je veux sur la page d'une Fiche l'Illustration en grand en tête, puis nom, Type, Alias, puis les blocs Texte (ouvert), Relations (ouvertes, avec leur nombre) et Notes qui la mentionnent (repliées, avec leur nombre).
94. En tant que Membre sur téléphone, je veux corriger le texte d'une Fiche ou d'une Note (et le titre d'une Note) par un bouton « Corriger » qui ouvre ses paragraphes en texte simple, Mentions écrites `@Nom`.
95. En tant que Membre sur téléphone, je veux corriger un Passage restreint que je vois comme le reste du texte, son étiquette affichée au-dessus.
96. En tant que Membre sur téléphone, je veux restreindre un ou plusieurs paragraphes qui se suivent par une action « Restreindre », et pouvoir l'annuler tant que je n'ai pas enregistré.
97. En tant que Membre sur téléphone, je veux que lever ou changer une restriction existante, changer une Visibilité, créer une Fiche, une Note ou une Relation et changer l'Illustration restent réservés à l'ordinateur, afin que l'écran reste simple.
98. En tant que Membre sur téléphone, je veux consulter l'historique sans pouvoir restaurer, la restauration restant sur ordinateur.

### Conflits et brouillons

99. En tant que Membre, je veux que mon enregistrement soit refusé sans rien écraser si quelqu'un a modifié, depuis que je l'ai ouvert, un élément que je vois et que j'ai moi aussi modifié.
100. En tant que Membre, je veux que des modifications concurrentes sur des éléments différents (nom, Alias, Type, Illustration, Visibilité, texte) soient toutes gardées sans avertissement.
101. En tant que Membre, je veux qu'un changement dans un Passage restreint que je ne vois pas ne soit jamais un Conflit pour moi.
102. En tant que Membre en Conflit, je veux garder mon brouillon intact dans l'éditeur, et voir à côté la version enregistrée par l'autre, filtrée selon ce que je vois, avec ses différences par rapport à la version que j'avais ouverte.
103. En tant que Membre en Conflit, je veux choisir « reprendre » (j'intègre ce qu'il a écrit puis je réenregistre) ou « garder la mienne » (sa version est remplacée mais reste dans l'historique).
104. En tant que Membre, je veux que mon texte en cours soit gardé dans le navigateur et proposé à la réouverture après un plantage ou une coupure, puis soumis à la même détection de Conflit.
105. En tant que Membre, je veux que rien ne soit publié tant que je n'ai pas enregistré.
106. En tant que Membre dont le texte disparaît pendant qu'il écrit (supprimé ou devenu invisible), je veux garder mon texte dans l'éditeur, avec un message qui explique que je ne peux plus enregistrer ici, sans révéler qui y a accès.

### Historique, suppression et Corbeille

107. En tant que Membre, je veux que chaque enregistrement crée une Version, gardée pour toujours.
108. En tant que Membre, je veux ouvrir l'historique d'une Fiche ou d'une Note par un bouton « Historique », et celui d'une Relation depuis son menu sur la page de la Fiche.
109. En tant que Membre, je veux voir les Versions de la plus récente à la plus ancienne, avec le Nom de Membre, la date et les éléments changés.
110. En tant que Membre, je veux que l'historique ne me montre que ce qui était visible pour moi à l'époque **et** aujourd'hui, et masque les Versions sans différence visible pour moi.
111. En tant que Membre, je veux ouvrir une Version en lecture seule, telle que je la vois, puis la restaurer en entier.
112. En tant que Membre, je veux que restaurer une Version crée une nouvelle Version, laisse dans leur état actuel les passages que je ne vois pas et passe par la détection de Conflit.
113. En tant que Membre, je veux que restaurer une Version dont les Membres choisis citent un Membre retiré la restaure telle quelle, lui compris, sans effet pour lui.
114. En tant que Membre, je veux supprimer ce que je vois, après confirmation, avec un message « Supprimé · Annuler » qui me laisse quelques secondes pour me rattraper.
115. En tant que Membre qui n'est pas MJ, je ne veux voir aucune trace d'un élément supprimé : absent des listes et de la recherche, page 404, Mentions en texte sans lien.
116. En tant que MJ, je veux une Corbeille qui liste les Fiches, Notes et Relations supprimées (sorte, Type, qui a supprimé, quand), filtrable par sorte, et où je consulte un élément en lecture seule avant de le restaurer.
117. En tant que MJ, je veux qu'un élément restauré revienne intact : même adresse, même Visibilité, historique complet, avec « supprimé par Tom » et « restauré par le MJ » dans son historique.
118. En tant que MJ, je veux qu'une Fiche restaurée revienne avec ses Relations (sauf celles supprimées pour elles-mêmes avant elle), et que ses Mentions redeviennent des liens d'elles-mêmes.
119. En tant que MJ, je veux que la Corbeille me signale qu'une Relation dont l'autre extrémité est dans la Corbeille ne peut se restaurer qu'après cette Fiche.
120. En tant que Membre, je veux supprimer un doublon en douceur, puisqu'il n'y a pas encore de Fusion, et corriger à la main les Mentions qui le visaient.

### Exploitation

121. En tant que développeur, je veux que l'application démarre seule avec le PC (systemd dans une distribution WSL dédiée) et redémarre après une panne.
122. En tant que développeur, je veux une sauvegarde quotidienne de la base (copie cohérente vérifiée par un contrôle d'intégrité) et du dossier des Illustrations vers un dossier Windows hors de WSL, avec 7 copies quotidiennes et 4 hebdomadaires, rattrapée au démarrage si elle a été manquée.
123. En tant que développeur, je veux une seule commande de déploiement : sauvegarde, build dans un dossier propre à la version, migrations, bascule, redémarrage.
124. En tant que développeur, je veux revenir à la version précédente et restaurer la sauvegarde d'avant déploiement si une mise à jour est cassée.
125. En tant que développeur, je veux une commande `status` qui affiche l'état du service, celui du tunnel et la date de la dernière sauvegarde réussie.
126. En tant que développeur, je veux un message Discord privé (webhook) quand une sauvegarde échoue ou que le service tombe pour de bon.
127. En tant que développeur, je veux un script qui démarre Entremondes en local sur une copie de sauvegarde, avec la connexion de test, afin de vérifier qu'une restauration marche vraiment.
128. En tant que développeur, je veux que l'adresse publique ne vive que dans la configuration (`ORIGIN` et l'URL de redirection Discord), afin de passer à Cloudflare Tunnel sans toucher au code.

## Implementation Decisions

### Pile (ADR 0003)

- SvelteKit 3 avec `adapter-node`, en TypeScript, et des composants Svelte 5 écrits avec les runes. Node 24 LTS, npm. Le CSS est celui, scopé, de chaque composant : ni Tailwind, ni bibliothèque de composants.
- SQLite par Drizzle et `better-sqlite3`, dans un seul fichier. Les migrations Drizzle ne vont que vers l'avant.
- Better Auth, avec Discord comme seul fournisseur. Ses tables sont générées pour Drizzle.
- Tiptap 3 pour l'édition, et `@tiptap/static-renderer` pour rendre le HTML côté serveur. Pas de Yjs (ADR 0002).
- Les Illustrations sont sur le disque, hors du dossier public, et réduites à l'envoi par `sharp` (taille maximale, format WebP).
- Un seul processus Node sous systemd, exposé par Tailscale Funnel. Ni Docker, ni Caddy.

### Modules

1. **La porte** (`WorldGateway`, le module profond central, ADR 0004). C'est le seul module qui lit et écrit le contenu d'un Monde. Chaque appel reçoit le lecteur (le Membre qui agit, résolu depuis la session et le Monde) et ne rend que ce qu'il voit. Elle refuse, avec la même réponse « introuvable », tout ce qui touche à ce que ce lecteur ne voit pas. Les routes et les `load` SvelteKit ne touchent jamais Drizzle directement. Son interface se compose d'opérations de domaine, pas de CRUD de tables :
   - Monde et Membres : créer un Monde, lister mes Mondes, rejoindre par Invitation (et choisir son Nom de Membre), voir ou remplacer l'Invitation (MJ), lister les Membres, changer son Nom de Membre, retirer ou réintégrer un Membre (MJ), ajouter un Type.
   - Lecture : ouvrir une Fiche (texte filtré, Alias, Illustration, Relations dans les deux sens, Notes qui la mentionnent), ouvrir une Note, lister les Fiches par Type, lister les Notes par date, chercher, suggérer pour `@`, servir une Illustration.
   - Écriture : créer et enregistrer une Fiche, une Note ou une Relation (avec la Version de départ, pour détecter le Conflit), changer une Visibilité, supprimer, annuler une suppression récente.
   - Historique et Corbeille : lister les Versions, ouvrir une Version, restaurer une Version, lister la Corbeille (MJ), restaurer depuis la Corbeille (MJ).
   - Un enregistrement rend soit la nouvelle Version, soit un Conflit (la version de l'autre filtrée pour le lecteur, et les éléments en Conflit), soit « introuvable ».
2. **Le modèle de document** (pur, sans base, utilisé par la porte). Il porte sur le JSON ProseMirror et :
   - donne à chaque paragraphe un identifiant aléatoire stable ;
   - découpe un texte en segments (le texte hors passage d'un côté, chaque Passage restreint de l'autre) ;
   - filtre un document pour un lecteur, en retirant tout passage invisible sans rien laisser à sa place ;
   - réinjecte les passages cachés dans un document reçu, selon la règle d'ancrage de l'ADR 0004 (après le paragraphe qui le précédait, sinon après le plus proche paragraphe antérieur qui existe encore, sinon en tête, en gardant l'ordre des passages consécutifs) ;
   - resserre par intersection les passages plus larges qu'un texte qui se restreint ;
   - extrait les Mentions de chaque segment (identifiant de la Fiche et nom figé) ;
   - compare deux états élément par élément (pour le Conflit et pour « éléments changés » dans l'historique).
3. **La règle de Visibilité** (pure). Elle décide si un lecteur voit un niveau donné, à partir du niveau, de l'Auteur, des Membres choisis, du rôle MJ et de l'état « retiré ». Le MJ voit tout. Un Membre retiré ne voit rien. Un Membre retiré cité dans des Membres choisis n'a aucun effet. L'Auteur est toujours inclus.
4. **L'index de recherche**, dans la porte : FTS5 avec le tokenizer `unicode61 remove_diacritics 2`, une ligne par segment, chacune avec la Visibilité de son segment et de son conteneur. Chaque mot est cherché en préfixe et tous les mots sont exigés. Classement : Fiches (nom > Alias > texte, bm25 dans chaque niveau), puis Notes (bm25). L'extrait vient du seul segment trouvé. Les compteurs sont calculés pour le lecteur. Les suggestions `@` utilisent la même correspondance, sur les noms et les Alias seulement. On met l'index à jour à chaque enregistrement, suppression et restauration, mais jamais au renommage d'une Fiche mentionnée (les Mentions restent indexées sous leur nom figé).
5. **L'authentification** (Better Auth). Un hook refuse de créer un compte sans Invitation valide en attente, sauf pour le tout premier compte. Le jeton d'Invitation, déposé avant le passage par Discord, survit à l'aller-retour OAuth. La connexion de test n'existe que si une variable d'environnement l'active **et** que l'application tourne en local. Le nom et l'avatar Discord sont mis à jour à chaque connexion.
6. **Les routes SvelteKit** (minces) : elles résolvent la session et le Membre, appellent la porte et traduisent « introuvable » en 404. La route des Illustrations sert le fichier avec `Cache-Control: private`, à une adresse qui change à chaque nouvelle Illustration et à chaque changement de Visibilité de la Fiche.
7. **L'éditeur** (Tiptap 3, côté navigateur) :
   - extension Mention, alimentée par les suggestions de la porte ;
   - un nœud « Passage restreint », qui englobe des paragraphes entiers et porte sa Visibilité, avec la bulle « Restreindre » (raccourci, puis `1` à `4`), la commande `/` et l'étiquette qui permet de modifier ou de lever la restriction ;
   - un attribut d'identifiant sur chaque paragraphe, conservé à la copie et créé pour chaque nouveau paragraphe ;
   - le brouillon local (stockage du navigateur, clé par Monde et par élément, avec la Version de départ), effacé à l'enregistrement réussi et quand le retrait du Membre est constaté ;
   - l'écran de Conflit (le brouillon à gauche, la version de l'autre et ses différences à droite, « reprendre » / « garder la mienne »).
8. **L'interface téléphone** : des mises en page adaptées sur les mêmes routes (pas d'application séparée). Elle comprend l'accueil de recherche, le bouton rond, la page de Fiche à blocs repliables et le mode « Corriger » en texte simple. Ce mode se convertit vers le même JSON (paragraphes avec leurs identifiants, Mentions `@Nom` résolues vers les Fiches visibles) et s'enregistre par la même opération de la porte. Les « Fiches vues récemment » sont gardées dans le navigateur, par Monde.
9. **L'exploitation** (des scripts hors de l'application) : les unités systemd (service avec `Restart=on-failure`, timer de sauvegarde avec `Persistent=true`), la sauvegarde par `VACUUM INTO` suivie de `PRAGMA integrity_check` et la rotation 7 + 4, la commande de déploiement, la commande `status`, le webhook Discord et le script de restauration de vérification.

### Schéma (au niveau des décisions)

- **Comptes** : les tables de Better Auth, plus le compte Discord (nom et avatar repris à chaque connexion).
- **Monde** : identifiant aléatoire, nom, jeton d'Invitation actuel (remplaçable), créateur. En première version, le créateur est le seul MJ.
- **Membre** : il lie un compte à un Monde. Il porte le Nom de Membre (unique dans le Monde sans tenir compte des majuscules, Membres retirés compris), le rôle MJ et une date de retrait (vide s'il est actif). Retirer, c'est remplir cette date. Réintégrer, c'est la vider. Rien n'est effacé.
- **Type** : propre à chaque Monde. La liste de départ est copiée à la création du Monde.
- **Fiche, Note, Relation** : identifiant aléatoire, Monde, Auteur, Version courante, date de suppression douce (plus l'auteur de la suppression). Une Relation a deux extrémités fixes.
- **Version** : un état complet et immuable. Pour une Fiche : nom, Alias, Type, Illustration, Visibilité, texte (le JSON ProseMirror complet, passages compris). Pour une Note : titre, Visibilité, texte. Pour une Relation : libellé, libellé inverse, Visibilité. Chaque Version porte son auteur, sa date et sa nature (enregistrement, restauration, suppression, restauration depuis la Corbeille, resserrement de passages).
- **Visibilité** : un niveau parmi `author_and_gm`, `chosen_members`, `world`, et la liste des Membres choisis le cas échéant. Elle est relative à l'Auteur de l'élément ou du passage. L'Auteur d'un passage est celui qui l'a créé.
- **Segments courants** (dérivés de la Version courante) : un par texte hors passage et un par passage, chacun avec sa Visibilité. Ils alimentent l'index FTS5 et les Mentions (identifiant de la Fiche visée, nom figé), d'où vient « Notes qui la mentionnent ».
- **Illustration** : fichier sur disque à nom aléatoire, jamais effacé tant qu'une Version le cite.

### Règles qui traversent les modules

- Une Version ancienne ne montre au lecteur que ce qui était visible pour lui **à l'époque et aujourd'hui**. Pour un élément supprimé depuis, on prend sa dernière Visibilité connue. Une Version sans différence visible pour lui n'apparaît pas.
- Restaurer une Version, c'est réenregistrer cette Version *telle que le lecteur la voit*. Les passages qu'il ne voit pas restent dans leur état actuel.
- Le Conflit se détecte élément par élément entre la Version de départ, la Version courante et l'envoi, en ne regardant que ce que le lecteur voit. Le texte compte comme un seul élément. « Garder la mienne » réenregistre par-dessus la Version courante, en ne remplaçant que les éléments en Conflit (ADR 0002).
- Une Mention garde l'identifiant de la Fiche. Elle est un lien si la Fiche est visible et non supprimée, sinon du texte au nom figé.
- Une Fiche supprimée emporte ses Relations (elles ne vont pas à part dans la Corbeille) et les ramène quand elle est restaurée.
- Le retrait d'un Membre est vérifié à chaque requête, pas seulement à la connexion.

## Testing Decisions

- **Ce qu'est un bon test** : il passe par une couture publique et vérifie un comportement observable (ce que le lecteur reçoit, ce qui est refusé, ce qu'on retrouve ensuite). Il ne regarde jamais les tables, les fonctions internes ou la forme du stockage. On peut réécrire l'intérieur de la porte sans toucher aux tests.
- **Couture principale : la porte.** On écrit des tests Vitest qui appellent les opérations de la porte sur une base SQLite en mémoire, migrée par les vraies migrations Drizzle, avec des Membres fictifs (par exemple Léa, Tom, Sam, et Camille comme MJ). Ils couvrent :
  - **les tests de fuite**, pour chaque chemin de lecture : pages de Fiche et de Note, listes et compteurs, recherche (résultats, extraits, compteurs), suggestions `@`, Relations, Notes qui mentionnent, Illustrations, historique (liste, Versions, éléments changés), écran de Conflit, Corbeille. Chaque chemin est vérifié pour un exclu, un Membre choisi, l'Auteur, le MJ et un Membre retiré. Un test de fuite cherche dans **toute** la donnée rendue (sérialisée) le marqueur d'un secret, et pas seulement dans le texte affiché ;
  - l'ancrage des Passages restreints (enregistrer sans les voir, effacer le paragraphe d'ancrage, vider le texte, passages consécutifs) ;
  - le refus de toute écriture qui touche à un élément invisible, et la réponse identique pour « invisible » et « inexistant » ;
  - le resserrement des passages, l'impossibilité d'exclure l'Auteur et le Conflit élément par élément ;
  - l'historique (Visibilité à l'époque et aujourd'hui, restauration), la suppression, l'annulation, la Corbeille et les Relations qui reviennent avec leur Fiche ;
  - l'Invitation (premier compte, refus sans Invitation, remplacement, Membre déjà présent), le Nom de Membre unique et le retrait (accès coupé, Invitation refusée, réintégration, contenus « l'Auteur et le MJ »).
- **Le modèle de document et la règle de Visibilité** sont testés à travers la porte, pas pour eux-mêmes. On n'ajoute un test direct que si un cas d'ancrage est trop pénible à monter à travers la porte.
- **Seconde couture : quelques parcours Playwright**, avec la connexion de test, pour ce que seul le navigateur montre : restreindre par la bulle et par `/`, Mention `@` par Alias, écran de Conflit à deux onglets, brouillon local retrouvé après rechargement, correction et « Restreindre » sur téléphone (fenêtre étroite), 404 d'une Fiche invisible et d'une Illustration, `Cache-Control: private` sur une Illustration.
- **Exploitation** : le script de restauration de vérification sert de test (démarrer sur une copie et se connecter avec la connexion de test). Il n'y a pas de test automatisé des unités systemd.
- **Prior art** : le dépôt n'a pas encore de code. Les deux prototypes (`prototype/passage-restreint`, `prototype/consulter-sur-telephone`) servent de référence pour les gestes et les écrans, pas pour les tests. Ces tests posent donc le modèle que suivront les autres.

## Out of Scope

- La **Fusion** de Fiches (l'ADR 0005 reste valable pour plus tard) : les doublons se suppriment en douceur.
- La **gestion des MJ et la vie d'un Monde** : nommer d'autres MJ, céder la place, quitter un Monde de soi-même, supprimer un Monde. On répare à la main dans la base si le MJ perd son accès.
- **Renommer ou supprimer un Type**, **comparer deux Versions**, **vider la Corbeille** pour de bon, le **bandeau de présence**.
- L'**édition en temps réel** (ADR 0002) et le **verrou**.
- L'**import des anciennes notes HTML**, la **vue en graphe** des Relations, la **galerie** de plusieurs images par Fiche.
- L'**écriture confortable sur téléphone** : seules la correction et l'ajout d'un Passage restreint y sont prévus.
- Les **autres connexions** (lien magique, mot de passe).
- La **tolérance aux fautes** dans la recherche, le **filtre par Type** dans les résultats et la **recherche multi-Mondes**.
- La **sauvegarde hors du PC** et la **page de maintenance**, l'**hébergement sur un serveur** et le passage à **Cloudflare Tunnel** (prévu, mais déclenché par les signes décrits dans le ticket 11).
- La **notification** d'un Membre retiré.
- Le **rattachement d'un Membre à la Fiche de son personnage**.

## Further Notes

- **Ordre de construction conseillé** : la porte, le modèle de document et la règle de Visibilité d'abord, avec leurs tests de fuite, avant tout écran. Ensuite la connexion et l'Invitation, puis les Fiches et les Notes sur ordinateur, les Relations, la recherche, l'historique et la Corbeille, le téléphone, et enfin l'exploitation.
- **À dire au MJ** : la Visibilité protège entre Membres, pas contre l'hébergeur. Le développeur a la base SQLite sur son disque.
- **Mise en service** : le développeur crée un Monde de test et en donne l'Invitation au MJ du jeu pour lui ouvrir un compte. Le MJ crée le vrai Monde, où le développeur entre comme simple Membre.
- **Funnel est une bêta** : il faut surveiller le débit des Illustrations. Leur réduction par `sharp` est là aussi pour lui.
- Les détails de chaque décision sont dans les tickets résolus listés dans « Decisions so far » de la [carte](map.md). En cas de doute, ces tickets et les ADR font foi.
