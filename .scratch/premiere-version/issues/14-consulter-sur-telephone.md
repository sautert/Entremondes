# Consulter Entremondes sur téléphone

Type: prototype
Status: resolved
Blocked by: 13

## Question

À quoi ressemble Entremondes sur un petit écran, pour **consulter et rechercher** pendant une séance (l'écriture confortable sur téléphone est hors périmètre) ? À montrer par un prototype :

- **Page d'une Fiche** : ordre et repli des blocs (texte, Alias, Illustration, Relations dans les deux sens, Notes qui la mentionnent) ; Mentions cliquables.
- **Recherche** : accès en un geste, résultats tels que décidés dans [Ce que trouve la recherche](13-ce-que-trouve-la-recherche.md).
- **Navigation** : changer de Monde, revenir en arrière, retrouver les Fiches récemment vues.
- **Écriture** : ce qui reste possible sur téléphone (rien, une Note rapide, une correction ?) et ce qui est masqué.

## Comments

- 2026-12-07 — Prototype prêt, en attente du verdict : branche locale `prototype/consulter-sur-telephone` (fichier `prototypes/consulter-sur-telephone/index.html`, à ouvrir tel quel) ; aussi en ligne, privé : https://claude.ai/artifact/JnWE3x3VeMhhXaugpAEzMJ. Trois variantes de navigation (A onglets du bas, B recherche d'abord, C fil de lecture), lecteur Léa ou MJ, et trois niveaux d'écriture sur téléphone (rien, Note rapide, correction), indépendants de la variante.

## Answer

Verdict après essai du prototype (branche locale `prototype/consulter-sur-telephone`, en ligne : https://claude.ai/artifact/JnWE3x3VeMhhXaugpAEzMJ), le 2026-12-07. Aucun terme nouveau, pas d'ADR : ce sont des choix d'interface, faciles à revenir dessus.

- **Navigation et recherche : celles de la variante B**, tout son habillage. Sur téléphone, l'accueil d'un Monde est un grand champ de recherche, avec dessous les Fiches vues récemment et des raccourcis pour parcourir (par Type, Notes par date). Un bouton rond de recherche, en bas à droite, la rouvre en plein écran depuis n'importe quelle page ; avant la frappe, la recherche montre aussi les Fiches vues récemment. Le nom du Monde, en haut, sert à changer de Monde ; une flèche de retour revient à l'écran précédent. Pas de barre d'onglets ni de fil de lecture.
- **Résultats** : ceux décidés dans [Ce que trouve la recherche](13-ce-que-trouve-la-recherche.md), sans adaptation : environ 8 pendant la frappe, Entrée ou « Voir les N résultats » ouvre la page de résultats.
- **Page d'une Fiche : celle de la variante A.** L'Illustration en grand en tête (absente si la Fiche n'en a pas), puis nom, Type, Alias ; puis des blocs repliables dans cet ordre : **Texte** (ouvert), **Relations** (ouvertes, avec leur nombre), **Notes qui la mentionnent** (repliées, avec leur nombre). Les Mentions sont cliquables ; un Passage restreint visible garde son étiquette.
- **Écriture sur téléphone : la correction seulement**, d'une Fiche ou d'une Note. Un bouton « Corriger » sur leur page ouvre leurs paragraphes en texte simple (pour une Note, son titre aussi), les Mentions écrites `@Nom`. Un **Passage restreint que le lecteur voit se corrige comme le reste**, son étiquette affichée au-dessus ; ce n'est pas un cas à part, puisque la porte de [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md) accepte déjà toute modification de ce que le Membre voit et remet seule les passages qu'il ne voit pas. On peut aussi **ajouter un Passage restreint** : une action « Restreindre » sur un paragraphe (ou plusieurs qui se suivent) ouvre le choix des Membres, comme sur ordinateur et au même grain, le paragraphe ; tant que la correction n'est pas enregistrée, on peut l'annuler. Ce qui reste sur ordinateur : lever un Passage restreint existant ou changer qui le voit, changer la Visibilité d'une Fiche ou d'une Note, créer une Fiche, une Note ou une Relation, changer l'Illustration. Les paragraphes invisibles pour le lecteur ne sont jamais envoyés. L'enregistrement suit les règles déjà décidées (version d'historique, détection de Conflit de [Modifications simultanées d'une même Fiche](08-modifications-simultanees.md)).
