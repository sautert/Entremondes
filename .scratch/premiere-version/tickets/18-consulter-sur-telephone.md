# 18 : Consulter sur téléphone

**What to build:** des mises en page adaptées sur les mêmes routes, pour chercher et consulter pendant la séance. L'accueil d'un Monde est un grand champ de recherche avec, dessous, les Fiches vues récemment et des raccourcis pour parcourir (par Type, Notes par date). Un bouton rond de recherche, en bas à droite de chaque page, ouvre la recherche en plein écran avec les Fiches vues récemment avant la frappe. On change de Monde en touchant son nom en haut, et on revient à l'écran précédent par une flèche. La page d'une Fiche montre l'Illustration en grand en tête, puis nom, Type, Alias, puis les blocs Texte (ouvert), Relations (ouvertes, avec leur nombre) et Notes qui la mentionnent (repliées, avec leur nombre). Les Fiches vues récemment sont gardées dans le navigateur, par Monde.

Source : spec, stories 90 à 93 ; module 8 ; ticket wayfinder 14 ; prototype « consulter-sur-telephone » (variantes B pour l'accueil, A pour la page de Fiche).

**Blocked by:** 10, 11, 12

**Status:** ready-for-agent

- [ ] Accueil de recherche avec récents et raccourcis
- [ ] Bouton rond et recherche plein écran
- [ ] Changement de Monde par l'en-tête ; flèche de retour
- [ ] Page de Fiche à blocs repliables, avec les nombres
- [ ] Les compteurs des blocs ne comptent que ce que le lecteur voit
- [ ] Parcours Playwright en fenêtre étroite
