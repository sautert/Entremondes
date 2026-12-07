# 10 : Mentions

**What to build:** en tapant `@` puis quelques lettres, un Membre voit des suggestions de Fiches (nom, Type, Alias qui a correspondu), trouvées par le nom ou un Alias avec la même correspondance que la recherche. Elles ne proposent jamais une Fiche qu'il ne voit pas. La Mention insérée affiche le nom de la Fiche même si on l'a trouvée par un Alias (`@forg` insère « Bren »). À la lecture, une Mention vers une Fiche visible est un lien qui affiche son nom actuel ; vers une Fiche invisible, c'est du texte sans lien, sous le nom figé au moment de l'écriture. Les Mentions fonctionnent dans les Notes comme dans les Fiches. La page d'une Fiche liste les Notes qui la mentionnent, en ne comptant que les Mentions placées dans des segments que le lecteur voit. Écrire une Note qui mentionne une Fiche ne modifie jamais cette Fiche (ni Version, ni Conflit). Les Mentions restent indexées sous leur nom figé : renommer une Fiche ne met pas l'index à jour.

Source : spec, stories 49 à 57 ; modules 2 (extraction des Mentions par segment), 4 et 7.

**Blocked by:** 09

**Status:** ready-for-agent

- [ ] Suggestions `@` par nom et par Alias, avec nom, Type et Alias trouvé ; insertion du nom de la Fiche
- [ ] Jamais de suggestion d'une Fiche invisible (test de fuite)
- [ ] Mention visible = lien au nom actuel ; Mention invisible = texte au nom figé, sans identifiant exploitable dans la donnée reçue
- [ ] « Notes qui la mentionnent » sur la page d'une Fiche, compté par segment visible (test de fuite avec une Mention dans un passage invisible)
- [ ] Mentions dans le texte d'une Fiche
- [ ] Mentionner une Fiche ne crée aucune Version de celle-ci
- [ ] Parcours Playwright : Mention par Alias
