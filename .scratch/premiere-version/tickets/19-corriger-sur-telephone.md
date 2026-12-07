# 19 : Corriger sur téléphone

**What to build:** sur téléphone, un bouton « Corriger » ouvre le texte d'une Fiche ou d'une Note (et le titre d'une Note) en paragraphes de texte simple, Mentions écrites `@Nom`. Un Passage restreint visible se corrige comme le reste, avec son étiquette affichée au-dessus. Une action « Restreindre » restreint un ou plusieurs paragraphes qui se suivent, et s'annule tant qu'on n'a pas enregistré. Ce mode se convertit vers le même JSON (paragraphes avec leurs identifiants, Mentions `@Nom` résolues vers les Fiches visibles) et s'enregistre par la même opération de la porte, Conflit compris. Lever ou changer une restriction existante, changer une Visibilité, créer une Fiche, une Note ou une Relation et changer l'Illustration n'y sont pas proposés. L'historique se consulte sans restauration.

Source : spec, stories 94 à 98 ; module 8 ; ticket wayfinder 14.

**Blocked by:** 15, 18

**Status:** ready-for-agent

- [ ] « Corriger » en texte simple, paragraphes et identifiants conservés
- [ ] `@Nom` résolu vers une Fiche visible, jamais vers une Fiche invisible
- [ ] Passage restreint visible corrigé avec son étiquette ; passages invisibles réinjectés comme sur ordinateur
- [ ] « Restreindre » des paragraphes consécutifs, annulable avant enregistrement
- [ ] Même enregistrement et même Conflit que sur ordinateur
- [ ] Actions réservées à l'ordinateur absentes ; historique en consultation seule
- [ ] Parcours Playwright en fenêtre étroite : corriger et restreindre
