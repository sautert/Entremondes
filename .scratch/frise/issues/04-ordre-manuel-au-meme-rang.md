# Ordre manuel au même rang

Status: ready-for-agent
Blocked by: 02

Voir `../spec.md` (section Ordre).

- Sur ordinateur, les flèches « monter / descendre » sur une ligne de la Frise la déplacent parmi les faits **visibles** de même rang. Elles n'apparaissent que si ce fait a un voisin visible de même rang dans ce sens. Elles sont absentes sur téléphone.
- Le déplacement est enregistré tout de suite. Il ne crée pas de Version, ne cause jamais de Conflit, et ne change pas la Version de la Fiche.
- L'ordre n'appartient pas à la Version. Il est stocké hors de `entry_revision`, par exemple un rang sur `entry`.
- Tout Membre qui voit les deux faits peut les réordonner. Les faits invisibles pour lui gardent leur position relative, et le déplacement ne révèle rien de leur existence (réponse identique, rien dans les données envoyées).
- Un fait qui reçoit un nouveau rang (Datation modifiée, Fiche restaurée de la Corbeille) se range après ceux qui l'occupent déjà.
- Un déplacement refusé (le fait n'est plus visible ou n'est plus au même rang) recharge simplement la Frise.
