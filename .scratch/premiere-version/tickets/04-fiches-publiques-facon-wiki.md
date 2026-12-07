# 04 : Fiches publiques façon wiki

**What to build:** un Membre crée une Fiche avec un nom, un Type, des Alias et un texte (éditeur Tiptap 3), l'ouvre et la modifie ; tout Membre peut modifier toute Fiche, façon wiki. Le Type se choisit dans la liste du Monde, et tout Membre peut ajouter un Type. Les Alias s'ajoutent, se modifient et se retirent. Chaque paragraphe du texte porte un identifiant aléatoire stable (créé pour chaque nouveau paragraphe, conservé à la copie). Chaque enregistrement crée une Version complète et immuable (aucun écran d'historique encore). La liste des Fiches se filtre par Type et se trie par nom. Le texte est rendu côté serveur par `@tiptap/static-renderer`.

Toutes les Fiches sont ici visibles de tout le Monde ; la Visibilité arrive au ticket 05.

Source : spec, stories 33 à 35, 38, 40, 43 (texte et Alias), 44, 46, 107 ; modules 2 (identifiants de paragraphe) et 7.

**Blocked by:** 01

**Status:** ready-for-agent

- [x] Créer, ouvrir et modifier une Fiche (nom, Type, Alias, texte)
- [x] Ajouter un Type au Monde et l'utiliser
- [x] Chaque paragraphe a un identifiant stable qui survit aux enregistrements
- [x] Chaque enregistrement crée une Version
- [x] La liste des Fiches se filtre par Type et se trie par nom
- [x] Une adresse de Fiche inexistante donne une 404 ; les identifiants sont aléatoires

## Comments

- « Conservé à la copie » est lu comme : l'identifiant survit à la copie de travail du Membre (ouvrir, modifier, enregistrer). Un paragraphe collé, même coupé-collé dans le même texte, reçoit un nouvel identifiant (comportement de `UniqueID`), pour qu'aucun identifiant ne soit en double ; le serveur remplace de toute façon un identifiant en double ou mal formé. Un Passage restreint ancré à un paragraphe déplacé ainsi retombe sur la règle de l'ADR 0004 (le plus proche paragraphe antérieur).
- « Paragraphe » couvre ici tout bloc qui peut précéder un Passage restreint : paragraphe, titre, liste, citation, bloc de code, séparateur (`blocksWithParagraphId` dans `src/lib/text/extensions.ts`).
- Un nouveau Type créé depuis le formulaire d'une Fiche reste dans le Monde même si l'enregistrement de la Fiche est ensuite refusé.
