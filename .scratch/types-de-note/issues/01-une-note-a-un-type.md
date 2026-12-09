# Une Note a un Type

Status: ready-for-agent

Voir `../spec.md`.

- Liste des Types de Note propre à chaque Monde, avec la liste de départ (Séance, Théorie,
  Réflexion perso, Autre) pour les nouveaux Mondes ; ajout d'un Type de Note par tout Membre actif.
- Migration : les Mondes existants reçoivent la liste de départ. Aucune Note en production ; les
  Notes d'une base de développement reçoivent « Autre ».
- Le Type est dans la Version de la Note : création, modification (Type obligatoire), restauration
  d'une Version, Conflit sur le Type.
- Formulaire de Note : choix du Type, prérempli par `?type=` s'il est donné, vide sinon ; ajout
  d'un Type depuis le formulaire comme pour les Fiches.
- Le Type s'affiche sur la page de la Note, dans la Corbeille et dans les résultats de recherche.
