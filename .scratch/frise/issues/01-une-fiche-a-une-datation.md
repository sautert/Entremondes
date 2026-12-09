# Une Fiche a une Datation

Status: ready-for-agent

Voir `../spec.md` (sections Modèle, Datation, Affichage d'une date).

- La Datation est dans la Version de la Fiche :
  - un instant, une période, ou une période en cours ;
  - chaque borne a une année, un mois et un jour facultatifs, et une case « vers » ;
  - ou aucune Datation.
- Une migration ajoute la Datation, vide pour les Fiches existantes.
- Le formulaire de Fiche, création et modification, sur ordinateur :
  - les champs de la Datation, avec un aperçu de son affichage ;
  - les refus : année absente ou non entière, jour sans mois, jour inexistant (le 29 février est permis), fin antérieure au début. Les messages vont dans `entry-problems.ts`.
- La Datation participe au Conflit comme le nom et le Type. Elle est restaurée avec une ancienne Version, et l'historique montre ses changements.
- La page de la Fiche montre sa Datation sous le nom, sans libellé d'ère pour l'instant (ticket 05).
- Le formulaire « Corriger » sur téléphone ne touche jamais la Datation : un enregistrement depuis le téléphone la garde telle quelle.
- La mise en forme d'une date (« 3 mai 312 », « vers 250 – 312 », « depuis 312 ») et la comparaison de deux bornes (le rang, spec « Ordre ») sont des fonctions pures, testées unitairement. Elles servent aux tickets suivants.
