# Retirer un Membre d'un Monde

Type: grilling
Status: resolved
Blocked by: 12

## Question

Que se passe-t-il quand le MJ **retire un Membre** d'un Monde, seul départ retenu par [Découper la première version](12-decouper-la-premiere-version.md) ? Sont repoussés : quitter de soi-même, nommer d'autres MJ, céder la place de MJ, supprimer un Monde (un Monde n'a qu'un MJ, son créateur, qui ne peut pas être retiré). À trancher :

- **Visibilités dont il est l'Auteur** : un « l'Auteur et le MJ » ou des « Membres choisis » dont l'Auteur est retiré (voir [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md) : personne ne peut exclure l'Auteur). Restent-ils tels quels, visibles du seul MJ, transférés ? Et les « Membres choisis » qui le listaient ?
- **Ses contenus et son Nom de Membre** : ce qui reste affiché (historique, Auteur, liste des Membres), et si son Nom de Membre se libère.
- **Retour** : un Membre retiré peut-il revenir par l'Invitation (voir [Connexion et invitation des Membres](04-connexion-et-invitation-des-membres.md)), le MJ doit-il la remplacer, et retrouve-t-il alors ce qu'il voyait ?
- **Restaurer une Version** dont la Visibilité « Membres choisis » cite un Membre retiré depuis (voir [Historique des modifications et corbeille du MJ](15-historique-et-corbeille.md)).
- **Effet immédiat** : ce qui arrive à ses sessions ouvertes et à ses brouillons locaux.

## Answer

Résolu le 2026-12-07 (grilling). Pas d'ADR : cela découle des décisions déjà prises et se défait facilement. Glossaire : ajout de **Membre retiré**.

1. **Mise à l'écart, pas effacement.** Le Membre devient un **Membre retiré** : il n'a plus aucun accès au Monde, mais il reste dans la base avec son identité, son Nom de Membre et l'Auteur de ce qu'il a créé.
2. **Ses contenus restent** tels quels (Fiches, Notes, Relations, Passages restreints), modifiables façon wiki par ceux qui les voient. Il n'y a pas de suppression groupée : le MJ supprime à la main ce qu'il veut, et ce qui est supprimé va dans la Corbeille.
3. **Effet immédiat**, par la porte unique : dès sa requête suivante, même dans un onglet ouvert, le Monde est pour lui une page 404 et un enregistrement en cours est refusé ; le Monde quitte sa liste de Mondes. Ses brouillons locaux de ce Monde sont effacés quand l'application constate le retrait. Les tests de fuite couvrent le Membre retiré.
4. **Geste du MJ** : bouton « Retirer » sur la ligne du Membre dans la liste des Membres, puis une confirmation qui rappelle que ses contenus restent et qu'il ne verra plus rien. Le MJ ne peut pas se retirer lui-même. Aucune notification n'est envoyée.
5. **Ses contenus « l'Auteur et le MJ »** gardent cette Visibilité : seul le MJ les voit désormais, et l'interface affiche « Léa (retirée) et le MJ ». Le MJ peut les élargir comme toute Visibilité. Rien ne s'élargit tout seul et l'Auteur ne change pas.
6. **« Membres choisis » qui le citent** : il reste dans ces listes, sans effet tant qu'il est retiré, affiché « (retiré) ». Là où il est l'Auteur, personne ne peut l'en enlever ; ailleurs, on peut l'enlever comme tout Membre. Le choix des Membres d'une Visibilité ne propose jamais un Membre retiré.
7. **Nom de Membre** : il reste affiché partout (historique, Auteur, Visibilité) avec « (retiré) » et reste réservé, si bien qu'aucun nouveau Membre ne peut le prendre. Le MJ voit les Membres retirés dans une section repliée de la liste des Membres.
8. **Retour** : l'Invitation est refusée à un Membre retiré, qui voit la même page qu'un lien invalide ; le MJ n'a donc pas à la remplacer après un retrait. Seul le MJ peut le **réintégrer**, depuis la section des Membres retirés. Le Membre retrouve alors exactement ce qu'il voyait : même identité, mêmes listes, même Nom de Membre.
9. **Restaurer une Version** dont les « Membres choisis » citent un Membre retiré depuis : la liste est restaurée telle quelle, lui compris. Elle reste sans effet pour lui, donc aucun traitement particulier n'est nécessaire.
