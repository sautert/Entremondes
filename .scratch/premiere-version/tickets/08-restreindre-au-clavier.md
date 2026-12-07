# 08 : Restreindre au clavier : `/` et raccourci 1–4

**What to build:** pour écrire un secret en pleine partie sans lâcher le clavier : une commande `/` en début de ligne ouvre un Passage restreint (`/léa` + Entrée pour « Léa et le MJ »), et Entrée sur une ligne vide en fin de passage en sort. Sur une sélection, un raccourci clavier ouvre le choix de la bulle, puis `1` à `4` choisissent les Visibilités courantes.

Source : spec, stories 70 (raccourci) et 71 ; ticket wayfinder 06 ; prototype « passage-restreint ».

**Blocked by:** 07

**Status:** ready-for-agent

- [ ] `/` + nom de Membre + Entrée ouvre un passage restreint à ce Membre et au MJ
- [ ] Entrée sur une ligne vide en fin de passage en sort
- [ ] Raccourci puis `1` à `4` restreint la sélection
- [ ] Parcours Playwright : restreindre par `/`
