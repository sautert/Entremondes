# Garantir la Visibilité côté serveur

Type: grilling
Status: open
Blocked by: 03, 05

## Question

Comment le serveur garantit-il qu'aucun contenu invisible pour un lecteur ne lui parvient, par aucun chemin ? À couvrir : passages restreints dans les textes, Relations, Mentions vers des Fiches invisibles, suggestions `@`, recherche globale, Illustrations, historique des modifications, et ce qui se passe quand quelqu'un modifie un texte contenant un passage qu'il ne voit pas (la recherche sur les éditeurs propose de remplacer chaque passage caché par un nœud opaque, porteur d'un simple identifiant, que le serveur remet en place à l'enregistrement : à valider). Probablement une ADR.
