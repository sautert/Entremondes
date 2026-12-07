# 08 : Restreindre au clavier : `/` et raccourci 1–4

**What to build:** pour écrire un secret en pleine partie sans lâcher le clavier : une commande `/` en début de ligne ouvre un Passage restreint (`/léa` + Entrée pour « Léa et le MJ »), et Entrée sur une ligne vide en fin de passage en sort. Sur une sélection, un raccourci clavier ouvre le choix de la bulle, puis `1` à `4` choisissent les Visibilités courantes.

Source : spec, stories 70 (raccourci) et 71 ; ticket wayfinder 06 ; prototype « passage-restreint ».

**Blocked by:** 07

**Status:** ready-for-agent

- [x] `/` + nom de Membre + Entrée ouvre un passage restreint à ce Membre et au MJ
- [x] Entrée sur une ligne vide en fin de passage en sort
- [x] Raccourci puis `1` à `4` restreint la sélection
- [x] Parcours Playwright : restreindre par `/`

## Comments

- Le raccourci est `Ctrl+Maj+H` (`⌘⇧H` sur Mac), celui du prototype ; la bulle l'affiche. `1` à `4` choisissent, dans l'ordre affiché, « moi et le MJ » puis chaque Membre et le MJ ; ils marchent aussi quand le choix s'ouvre par la bulle.
- La commande `/` ne s'ouvre que dans un paragraphe au premier niveau du texte (ni dans un passage, ni dans une liste ou une citation), le curseur en fin de ligne. Elle propose « moi et le MJ » (`/moi`, `/mj`), chaque Membre et le MJ (accents et majuscules ignorés : `/lea` trouve Léa), et « Plusieurs Membres… » qui ouvre le choix complet. Échap l'écarte ; sans choix qui corresponde, Entrée fait un retour à la ligne ordinaire.
- Entrée sur une ligne vide en fin de passage la sort du passage ; si cette ligne vide était tout le passage (`/léa` puis Entrée tout de suite), le passage disparaît.
- Revue : « Plusieurs Membres… » n'efface la commande qu'au choix (Annuler la laisse en place) ; Échap retient la commande par l'identifiant du paragraphe, pas par sa position ; le raccourci s'annonce `Meta+Shift+H` sur Mac.
- Laissé tel quel : le menu `/` s'ouvre dès que le curseur est en fin d'une ligne qui commence par `/` (même tapée avant, ou collée) ; sans choix qui corresponde, Entrée reste un retour à la ligne, donc une ligne comme `/etc/hosts` ne gêne pas. Le raccourci sans sélection restreignable est avalé sans effet.
