# Ce que trouve la recherche

Type: grilling
Status: resolved
Blocked by:

## Question

Que cherche la **recherche globale rapide** et comment présente-t-elle ce qu'elle trouve ? Le filtrage est décidé : index tenu segment par segment, chacun avec sa Visibilité (voir [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md)). À trancher :

- **Ce qui est cherché** : noms des Fiches, Alias, texte des Fiches, Notes, libellés de Relations, Types ? Les Fiches supprimées en douceur, jamais ?
- **Comment ça cherche** : préfixe pendant la frappe, tolérance aux accents et aux fautes, majuscules ; ce que permet SQLite FTS5 avec la pile retenue ([Choisir la pile technique](05-choisir-la-pile-technique.md)).
- **Ordre et présentation des résultats** : Fiches d'abord, nom avant Alias avant texte ? extrait autour du mot trouvé (sans rien laisser deviner d'un passage caché) ? filtre par Type ?
- **Où elle vit** : champ toujours présent, raccourci clavier, même mécanisme que les suggestions `@` ou non.
- **Portée** : le Monde courant seulement.

## Answer

Résolu le 2026-12-07 (grilling). Aucun terme nouveau, pas d'ADR : ce sont des choix d'interface et d'index, faciles à revenir dessus. Le filtrage reste celui de [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md) (index par segment, une seule porte).

- **Ce qui est cherché** : noms des Fiches, Alias, texte des Fiches, titre et texte des Notes. Pas les libellés de Relations (on les lit sur la page de la Fiche) ; les Types ne sont pas cherchés comme du texte, ils servent seulement à présenter les résultats. Jamais les éléments supprimés en douceur (la corbeille du MJ a son écran) ni les anciennes versions (l'historique a le sien).
- **Correspondance** : insensible à la casse et aux accents (FTS5, tokenizer `unicode61` avec `remove_diacritics 2`), chaque mot tapé cherché en **préfixe** (`forg` trouve « Forgeron »), **tous** les mots exigés. Pas de tolérance aux fautes en première version (FTS5 ne la fait pas) ; à rouvrir si le groupe en souffre.
- **Ordre et présentation** : **Fiches d'abord, puis Notes**. Fiches : correspondance par nom, puis par Alias, puis par texte, bm25 à l'intérieur de chaque niveau ; chaque résultat montre le nom, le Type, et l'Alias trouvé ou un extrait du paragraphe trouvé, mot surligné. Notes : titre, date, extrait, par pertinence. L'extrait vient du seul segment où le mot a été trouvé, donc d'un segment visible pour le lecteur. Pas de filtre par Type (la liste des Fiches par Type sert à parcourir).
- **Où elle vit** : un champ toujours présent dans l'en-tête de chaque page d'un Monde, raccourci `/` ou Ctrl+K ; liste déroulante d'environ 8 résultats pendant la frappe, Entrée ouvre une page de résultats complète, qui a sa propre adresse. Les suggestions `@` partagent la même correspondance sur les noms et les Alias (mais ne cherchent jamais dans les textes).
- **Quand** : à partir de 2 caractères, après ~150 ms de pause ; sinon « Rien trouvé pour « … » », sans proposer de créer une Fiche.
- **Portée** : le Monde courant seulement ; pas de recherche depuis la liste de mes Mondes.
- **Mentions** : indexées sous le **nom figé** au moment où elles ont été écrites, sans réindexation au renommage d'une Fiche. Pour une Fiche invisible, c'est le nom affiché, donc rien n'est révélé ; pour une Fiche visible renommée, la Fiche elle-même et ses « Notes qui la mentionnent » couvrent le besoin.
- **Rien n'est révélé par les résultats** : une Fiche trouvée seulement par un mot d'un Passage restreint n'apparaît que pour qui voit ce passage ; les nombres de résultats sont calculés par lecteur, jamais globaux. Les tests de fuite couvrent aussi ces compteurs.
- **Hypothèse confirmée** : une Note a un titre.
