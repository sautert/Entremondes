# Design : la direction « Carnet + navigation Grimoire »

Status: ready-for-agent

## Question

Quel style pour Entremondes, au-delà du style de base lisible (ambiance, mise en page et
navigation, pages de lecture, thème sombre) ?

## Ce qui a été comparé

Quatre maquettes jetables sur la page d'une Fiche, conservées sur la branche
`prototype/design-directions` (`src/lib/prototype/`, `?variant=A|B|C|D`, `?theme=sombre`) :

- A Grimoire : livre de campagne, serif, en-tête centré, petites capitales ;
- B Atlas : outil de référence, barre latérale, encadré à droite ;
- C Carnet : immersif, Illustration en bannière, pastilles, onglets ;
- D : la page de Fiche de C sous la navigation de A.

## Décision (2026-12-09)

D, sur tout le site :

- **Navigation** : l'en-tête de A (nom du Monde centré en petites capitales, sections en
  dessous), avec ce que l'en-tête actuel fait déjà (changer de Monde, retour et accueil sur
  téléphone, bouton rond de recherche, compte).
- **Fiche** : bannière (l'Illustration, ou la Couleur du Monde sans Illustration), Type en
  pastille, Alias et Visibilité en pastilles, actions en boutons ronds ; Texte / Relations /
  Notes en **onglets, sur ordinateur comme sur téléphone** ; Relations en cartes, Notes en frise.
  L'Illustration se voit en entier par un bouton sur la bannière.
- **Jetons** de C : fond clair neutre, titres serif, corps sans serif, coins arrondis.
- **Thème sombre** : suit l'appareil, avec un bouton clair/sombre qui retient le choix dans le
  navigateur. Chaque Couleur de Monde a sa teinte sombre, contraste vérifié par un test.
