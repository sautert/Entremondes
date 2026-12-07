# 17 : Retirer et réintégrer un Membre

**What to build:** le MJ retire un Membre depuis sa ligne dans la liste des Membres, après une confirmation qui rappelle que ses contenus restent et qu'il ne verra plus rien ; il ne peut pas se retirer lui-même. Le retrait est vérifié à chaque requête. Le Membre retiré reçoit une 404 pour le Monde dès sa requête suivante, même dans un onglet ouvert. Le Monde quitte sa liste, tout enregistrement en cours est refusé, et ses brouillons locaux de ce Monde sont effacés dès que l'application constate le retrait. L'Invitation lui montre la même page qu'un lien invalide.

Ses contenus restent tels quels et modifiables façon wiki. Ses contenus « l'Auteur et le MJ » gardent cette Visibilité (« Léa (retirée) et le MJ »), élargissable comme toute autre. Son nom reste affiché partout avec « (retiré) » et reste réservé. Cité dans des Membres choisis, il y reste affiché « (retiré) » sans effet, et le choix des Membres ne le propose jamais. Une Version restaurée qui le cite le garde, sans effet. Le MJ voit les Membres retirés dans une section repliée et peut les réintégrer : le Membre retrouve exactement ce qu'il voyait, avec la même identité et le même Nom de Membre.

Source : spec, stories 20 à 32, 113 ; module 3 ; ticket wayfinder 16.

**Blocked by:** 05, 14

**Status:** ready-for-agent

- [ ] Retrait depuis la liste avec confirmation ; impossible pour le MJ sur lui-même
- [ ] 404 à la requête suivante ; Monde absent de sa liste ; enregistrement refusé
- [ ] Brouillons du Monde effacés quand le retrait est constaté
- [ ] Invitation refusée comme un lien invalide
- [ ] Affichage « (retiré) » ; Nom de Membre réservé ; jamais proposé dans les Membres choisis ; sans effet quand il y est cité
- [ ] Réintégration à l'identique
- [ ] Tests de fuite étendus au cas « Membre retiré » sur les chemins de lecture existants
