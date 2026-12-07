# 07 : Passages restreints côté serveur, bulle et étiquette

**What to build:** dans le texte d'une Fiche ou d'une Note, un Membre sélectionne un ou plusieurs paragraphes entiers et clique sur « Restreindre » dans la bulle pour leur donner une Visibilité. Une étiquette (« 🔒 Léa et le MJ ») marque chaque Passage restreint qu'il voit et permet de modifier ou de lever la restriction. Un Membre exclu ne voit **aucune trace** du passage, ni à l'écran ni dans les données reçues par son navigateur. Il peut modifier le reste du texte et enregistrer sans jamais effacer ni déplacer le passage. Le serveur le réinjecte selon la règle d'ancrage de l'ADR 0004 : après le paragraphe qui le précédait, sinon après le plus proche paragraphe antérieur qui existe encore, sinon en tête, en gardant l'ordre des passages consécutifs.

Un passage n'est jamais plus large que son texte, et les passages ne s'imbriquent pas. Restreindre un texte resserre par intersection ses passages plus larges, avec une Version de nature « resserrement » ; élargir le texte n'élargit jamais ses passages. L'Auteur d'un passage est celui qui l'a créé. On peut supprimer un texte qui contient des passages qu'on ne voit pas (la suppression elle-même arrive au ticket 16 : ici, vider le texte).

Le modèle de document (pur) découpe le texte en segments, filtre pour un lecteur, réinjecte et resserre ; les segments courants sont gardés pour la recherche et les Mentions.

Source : spec, stories 70 (bulle), 72 à 78 ; module 2 ; ADR 0004 ; tickets wayfinder 06 et 07 ; prototype « passage-restreint » pour le geste.

**Blocked by:** 06

**Status:** ready-for-agent

- [ ] La bulle « Restreindre » restreint des paragraphes entiers ; l'étiquette modifie ou lève la restriction
- [ ] Tests de fuite : pages de Fiche et de Note, pour un exclu, un Membre choisi, l'Auteur du passage et le MJ
- [ ] Ancrage : enregistrer sans voir, effacer le paragraphe d'ancrage, vider le texte, passages consécutifs
- [ ] Jamais de passage plus large que le texte, jamais d'imbrication
- [ ] Resserrement par intersection, tracé par une Version ; élargir le texte ne touche pas aux passages
- [ ] Les segments courants (texte hors passage, chaque passage) sont tenus à jour à chaque enregistrement
- [ ] Parcours Playwright : restreindre par la bulle, puis vérifier qu'un autre Membre ne voit rien
