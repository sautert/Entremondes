# 15 : Historique

**What to build:** un bouton « Historique » sur une Fiche ou une Note (et une entrée du menu d'une Relation sur la page de la Fiche) ouvre la liste de ses Versions, de la plus récente à la plus ancienne, avec le Nom de Membre, la date et les éléments changés. L'historique ne montre que ce qui était visible pour le lecteur **à l'époque et aujourd'hui**, et masque les Versions sans différence visible pour lui. On ouvre une Version en lecture seule, telle qu'on la voit, puis on la restaure en entier. Restaurer crée une nouvelle Version, laisse dans leur état actuel les passages que le lecteur ne voit pas et passe par la détection de Conflit.

Source : spec, stories 107 à 112 ; « Règles qui traversent les modules » ; ticket wayfinder 15.

**Blocked by:** 13

**Status:** ready-for-agent

- [ ] Historique d'une Fiche, d'une Note et d'une Relation
- [ ] Qui, quand, éléments changés
- [ ] Visibilité à l'époque **et** aujourd'hui ; Versions sans différence visible masquées
- [ ] Ouvrir une Version en lecture seule ; la restaurer en entier
- [ ] La restauration laisse les passages invisibles en l'état et passe par le Conflit
- [ ] Tests de fuite : liste, Version ouverte, éléments changés (passage invisible à l'époque, Visibilité resserrée depuis)
