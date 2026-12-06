# Éditeurs de texte capables de Mentions et de passages restreints

Type: research
Status: resolved
Blocked by:

## Question

Quels éditeurs de texte web (TypeScript) permettent à la fois :

- des **Mentions** `@` avec autocomplétion alimentée par le serveur (noms et Alias de Fiches) ;
- de marquer un **passage** d'un texte avec une Visibilité (un nœud ou une marque personnalisée) ;
- un format de document stocké que le **serveur peut filtrer** avant de l'envoyer (retirer les passages qu'un lecteur ne doit pas voir), sans que le client reçoive jamais le contenu caché ;
- une lecture correcte sur téléphone ;
- éventuellement l'édition simultanée à plusieurs.

Candidats à examiner au minimum : Tiptap / ProseMirror, Lexical, BlockNote, Milkdown, un Markdown étendu (syntaxe maison pour les passages).

Livrable : comparatif court, avec pour chacun le format stocké (JSON, Markdown…) et la difficulté du filtrage côté serveur.

## Answer

Tiptap 3 (ProseMirror, MIT, très actif) est le meilleur candidat : Mention officielle (`id`, `label`, suggestions depuis une API), document stocké en JSON en arbre, que le serveur Node filtre par simple parcours et rend en HTML sans DOM (`@tiptap/static-renderer`).
Lexical (0.x, pas de Mention publiée), BlockNote (schéma par blocs, paquets XL en GPL ou payants), Milkdown et un Markdown maison (reparsing, syntaxe à inventer) sont moins adaptés.
Le vrai problème est l'enregistrement façon wiki : la version filtrée doit remplacer chaque passage caché par un nœud atomique opaque, et le serveur doit réinjecter le contenu caché à l'enregistrement.
L'édition simultanée (Yjs) est incompatible avec les passages restreints, car un YDoc ne peut pas appliquer de permissions partielles : à écarter pour la première version.

Détail : [research/03-editeurs-de-texte-riche.md](../research/03-editeurs-de-texte-riche.md)
