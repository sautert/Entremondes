# 07 : Passages restreints côté serveur, bulle et étiquette

**What to build:** dans le texte d'une Fiche ou d'une Note, un Membre sélectionne un ou plusieurs paragraphes entiers et clique sur « Restreindre » dans la bulle pour leur donner une Visibilité. Une étiquette (« 🔒 Léa et le MJ ») marque chaque Passage restreint qu'il voit et permet de modifier ou de lever la restriction. Un Membre exclu ne voit **aucune trace** du passage, ni à l'écran ni dans les données reçues par son navigateur. Il peut modifier le reste du texte et enregistrer sans jamais effacer ni déplacer le passage. Le serveur le réinjecte selon la règle d'ancrage de l'ADR 0004 : après le paragraphe qui le précédait, sinon après le plus proche paragraphe antérieur qui existe encore, sinon en tête, en gardant l'ordre des passages consécutifs.

Un passage n'est jamais plus large que son texte, et les passages ne s'imbriquent pas. Restreindre un texte resserre par intersection ses passages plus larges, avec une Version de nature « resserrement » ; élargir le texte n'élargit jamais ses passages. L'Auteur d'un passage est celui qui l'a créé. On peut supprimer un texte qui contient des passages qu'on ne voit pas (la suppression elle-même arrive au ticket 16 : ici, vider le texte).

Le modèle de document (pur) découpe le texte en segments, filtre pour un lecteur, réinjecte et resserre ; les segments courants sont gardés pour la recherche et les Mentions.

Source : spec, stories 70 (bulle), 72 à 78 ; module 2 ; ADR 0004 ; tickets wayfinder 06 et 07 ; prototype « passage-restreint » pour le geste.

**Blocked by:** 06

**Status:** ready-for-agent

- [x] La bulle « Restreindre » restreint des paragraphes entiers ; l'étiquette modifie ou lève la restriction
- [x] Tests de fuite : pages de Fiche et de Note, pour un exclu, un Membre choisi, l'Auteur du passage et le MJ
- [x] Ancrage : enregistrer sans voir, effacer le paragraphe d'ancrage, vider le texte, passages consécutifs
- [x] Jamais de passage plus large que le texte, jamais d'imbrication
- [x] Resserrement par intersection, tracé par une Version ; élargir le texte ne touche pas aux passages
- [x] Les segments courants (texte hors passage, chaque passage) sont tenus à jour à chaque enregistrement
- [x] Parcours Playwright : restreindre par la bulle, puis vérifier qu'un autre Membre ne voit rien

## Comments

- Le passage est un nœud `restrictedPassage` au premier niveau du texte seulement (le `doc` accepte `(block | restrictedPassage)+`, le passage contient `block+`) : ni imbrication, ni passage dans une liste ou une citation. Il porte `id` (aléatoire, comme les paragraphes), `authorId`, `visibility` et `memberIds`.
- La porte ne croit pas l'envoi sur l'Auteur : un passage connu garde son Auteur, un passage nouveau a pour Auteur celui qui enregistre. Un envoi qui reprend l'identifiant d'un passage caché crée un passage nouveau, sans toucher au caché : le refuser (comme le disait l'ADR 0004) trahirait son existence à qui en a gardé l'identifiant (relevé en revue). Un passage « tout le Monde » est refusé (`invalid-text`) : lever la restriction, c'est retirer le passage.
- L'ancrage : un passage caché va après le bloc qui le précédait ; pour un passage visible qui le précédait, ses blocs comptent aussi (du dernier au premier), pour survivre à la levée de sa restriction. Un texte vidé par un exclu ne garde que ses passages cachés.
- Le resserrement se fait à chaque enregistrement, pour tout passage (visible ou non) plus large que le texte : une Version `save`, puis une Version `narrowing`. Elle n'est pas encore observable par la porte : à tester par l'historique (ticket 15). Les segments courants (table `text_segment`) sont testés par leur découpe ; la porte les lira avec la recherche (ticket 09).
- L'avertissement « tu ne verras plus ce passage » est dans le choix de l'éditeur seulement ; la porte ne demande pas de confirmation pour un passage.
- Un passage « l'Auteur et le MJ » dont l'Auteur ne voit plus le texte reste tel quel (on n'exclut jamais l'Auteur) : la recherche (ticket 09) devra exiger la Visibilité du segment **et** celle du texte.
- Le test direct de `segmentsOf` est une exception à « testé à travers la porte » : les segments ne s'y voient pas avant le ticket 09.
