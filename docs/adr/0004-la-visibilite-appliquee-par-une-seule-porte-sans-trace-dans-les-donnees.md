# La Visibilité appliquée par une seule porte, sans trace dans les données

Tout contenu d'un **Monde** est lu et écrit à travers un seul module, qui reçoit le **Membre** lecteur et ne rend que ce qu'il voit. Ce module refuse aussi tout enregistrement qui toucherait à ce que ce **Membre** ne voit pas. Les routes n'accèdent jamais directement à la base. Un **Passage restreint** que le lecteur ne voit pas ne laisse aucune trace, ni à l'écran ni dans les données que reçoit le navigateur : il est retiré du document, sans rien qui marque sa place. Pour le remettre en place quand quelqu'un enregistre le texte sans le voir, le serveur l'**ancre** au paragraphe qu'il suit. Chaque paragraphe porte pour cela un identifiant aléatoire, qui ne révèle ni ordre ni trous. Le groupe a fait ce choix parce que la règle « aucune trace » vaut aussi pour qui ouvre les outils de développement, et parce qu'une Visibilité appliquée route par route finit toujours par oublier un chemin (recherche, suggestions `@`, historique, compteurs…).

## Considered Options

- **Un nœud opaque à la place du passage caché** (`{type: "hidden", id}`, recommandé par la recherche sur les éditeurs) : écarté. Le serveur n'aurait rien à deviner à l'enregistrement, mais le nœud apparaîtrait dans les données reçues par le navigateur et dirait « il y a un secret ici ».
- **Filtrer dans chaque route** : écarté. Chaque nouvel écran deviendrait une occasion de fuite. Avec une seule porte, une suite de tests de fuite peut couvrir tous les chemins.

## Consequences

- Quand le paragraphe d'ancrage a été effacé, le serveur replace le passage après le paragraphe le plus proche *avant* lui, dans l'ancien ordre, qui existe encore. S'il n'en reste aucun, il le met en tête du texte. Plusieurs passages qui se suivaient gardent leur ordre.
- La recherche et les **Mentions** sont tenues segment par segment, le texte hors passage d'un côté et chaque passage de l'autre, chacun avec sa **Visibilité**. Un mot ou une **Mention** présents seulement dans un passage caché ne font donc remonter ni résultat, ni « Note qui la mentionne ».
- Une **Fiche** invisible donne la même page « introuvable » qu'une **Fiche** inexistante, et les adresses utilisent des identifiants aléatoires.
