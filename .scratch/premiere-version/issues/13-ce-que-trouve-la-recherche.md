# Ce que trouve la recherche

Type: grilling
Status: open
Blocked by:

## Question

Que cherche la **recherche globale rapide** et comment présente-t-elle ce qu'elle trouve ? Le filtrage est décidé : index tenu segment par segment, chacun avec sa Visibilité (voir [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md)). À trancher :

- **Ce qui est cherché** : noms des Fiches, Alias, texte des Fiches, Notes, libellés de Relations, Types ? Les Fiches supprimées en douceur, jamais ?
- **Comment ça cherche** : préfixe pendant la frappe, tolérance aux accents et aux fautes, majuscules ; ce que permet SQLite FTS5 avec la pile retenue ([Choisir la pile technique](05-choisir-la-pile-technique.md)).
- **Ordre et présentation des résultats** : Fiches d'abord, nom avant Alias avant texte ? extrait autour du mot trouvé (sans rien laisser deviner d'un passage caché) ? filtre par Type ?
- **Où elle vit** : champ toujours présent, raccourci clavier, même mécanisme que les suggestions `@` ou non.
- **Portée** : le Monde courant seulement.
