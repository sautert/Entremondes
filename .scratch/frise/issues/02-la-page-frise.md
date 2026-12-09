# La page Frise

Status: ready-for-agent
Blocked by: 01

Voir `../spec.md` (sections Ordre, La page Frise, Accès, Vocabulaire dans le code).

- Page `/mondes/<worldId>/frise` :
  - les Fiches datées que le Membre voit, hors Corbeille, de la plus ancienne en haut, triées par rang ;
  - à rang égal, dans l'ordre où elles ont reçu ce rang (l'ordre manuel viendra au ticket 04) ;
  - une période apparaît une seule fois, à son début.
- Chaque ligne : la date ou la période, le nom (lien vers la Fiche) et le Type. Chaque ligne a une ancre.
- Des repères de siècle, et une liste des siècles présents qui saute à leur repère.
- Un message pour une Frise vide.
- La page d'une Fiche datée renvoie vers son ancre sur la Frise.
- Le lien « Frise » dans la navigation du Monde, après « Notes ». Le raccourci « Frise » sur l'accueil du Monde, sur téléphone.
- Aucune trace d'une Fiche invisible : ni ligne, ni repère de siècle qui n'existerait que pour elle, ni donnée envoyée au navigateur. Tests de fuite avec `testing/leak.ts`.
- Renomme `.timeline` et les commentaires « en frise » de la page Notes et de la page Fiche (les Notes qui la mentionnent).
