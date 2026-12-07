# 10 : Mentions

**What to build:** en tapant `@` puis quelques lettres, un Membre voit des suggestions de Fiches (nom, Type, Alias qui a correspondu), trouvées par le nom ou un Alias avec la même correspondance que la recherche. Elles ne proposent jamais une Fiche qu'il ne voit pas. La Mention insérée affiche le nom de la Fiche même si on l'a trouvée par un Alias (`@forg` insère « Bren »). À la lecture, une Mention vers une Fiche visible est un lien qui affiche son nom actuel ; vers une Fiche invisible, c'est du texte sans lien, sous le nom figé au moment de l'écriture. Les Mentions fonctionnent dans les Notes comme dans les Fiches. La page d'une Fiche liste les Notes qui la mentionnent, en ne comptant que les Mentions placées dans des segments que le lecteur voit. Écrire une Note qui mentionne une Fiche ne modifie jamais cette Fiche (ni Version, ni Conflit). Les Mentions restent indexées sous leur nom figé : renommer une Fiche ne met pas l'index à jour.

Source : spec, stories 49 à 57 ; modules 2 (extraction des Mentions par segment), 4 et 7.

**Blocked by:** 09

**Status:** ready-for-agent

- [x] Suggestions `@` par nom et par Alias, avec nom, Type et Alias trouvé ; insertion du nom de la Fiche
- [x] Jamais de suggestion d'une Fiche invisible (test de fuite)
- [x] Mention visible = lien au nom actuel ; Mention invisible = texte au nom figé, sans identifiant exploitable dans la donnée reçue
- [x] « Notes qui la mentionnent » sur la page d'une Fiche, compté par segment visible (test de fuite avec une Mention dans un passage invisible)
- [x] Mentions dans le texte d'une Fiche
- [x] Mentionner une Fiche ne crée aucune Version de celle-ci
- [x] Parcours Playwright : Mention par Alias

## Comments

- Une Mention envoyée sans identifiant (celle qu'un Membre a reçue vers une Fiche qu'il ne voit pas) reprend, à l'enregistrement, la Fiche de la Mention invisible de même nom figé, dans l'ordre : il ne peut ni la perdre, ni viser une Fiche qu'il ne voit pas. Une Mention vers une Fiche invisible ou inconnue envoyée avec son identifiant est gardée sans lien.
- Réenregistrer un texte garde le nom figé de chaque Mention ; seule une Mention nouvelle prend le nom actuel de la Fiche. Sinon, l'enregistrement d'un Membre qui voit la Fiche ferait connaître son nouveau nom à ceux qui ne la voient pas.
- « Notes qui la mentionnent » ne liste que des Notes ; les Fiches qui en mentionnent une autre n'y figurent pas (la spec ne parle que des Notes).
- La Mention affiche le nom seul, sans `@`, dans l'éditeur comme à la lecture.
- Pas encore de test de fuite pour un Membre retiré : le retrait n'existe pas avant le ticket 17 (`readerOf` refuse déjà un Membre retiré). Les Fiches supprimées viendront avec le ticket 16.
