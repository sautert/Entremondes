# Garantir la Visibilité côté serveur

Type: grilling
Status: open
Blocked by: 03, 05

## Question

Comment le serveur garantit-il qu'aucun contenu invisible pour un lecteur ne lui parvient, par aucun chemin ? À couvrir : passages restreints dans les textes, Relations, Mentions vers des Fiches invisibles, suggestions `@`, recherche globale, Illustrations, historique des modifications, et ce qui se passe quand quelqu'un modifie un texte contenant un passage qu'il ne voit pas (la recherche sur les éditeurs propose de remplacer chaque passage caché par un nœud opaque, porteur d'un simple identifiant, que le serveur remet en place à l'enregistrement : à valider). Contraintes issues d'[Écrire et lire un passage restreint](06-ecrire-et-lire-un-passage-restreint.md) : un passage caché ne laisse **aucune trace** pour qui ne le voit pas (le nœud opaque dans les données envoyées en est-il une ?) ; un passage couvre des paragraphes entiers ; où le remettre si le texte autour a été effacé ? Probablement une ADR.
