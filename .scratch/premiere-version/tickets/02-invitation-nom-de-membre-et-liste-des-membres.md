# 02 : Invitation, Nom de Membre et liste des Membres

**What to build:** le MJ d'un Monde voit et copie l'Invitation, et peut la remplacer par un nouveau lien (l'ancien cesse alors de fonctionner). Un Membre qui n'est pas MJ ne la voit jamais. Une personne connectée qui ouvre l'Invitation entre directement dans le Monde, sans validation, après avoir choisi son Nom de Membre (prérempli avec son nom de compte). Un Membre déjà présent qui rouvre l'Invitation arrive simplement sur le Monde. Le Nom de Membre est unique dans le Monde sans tenir compte des majuscules, et chacun peut changer le sien. Tout Membre voit la liste des Membres (Nom de Membre, nom et avatar du compte).

Tout se vérifie avec la connexion de test ; Discord vient au ticket 03.

Source : spec, stories 4 à 8, 16 à 19 ; ticket wayfinder 04.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Le MJ voit, copie et remplace l'Invitation ; l'ancien lien donne la page « Invitation invalide »
- [ ] Un Membre non MJ ne reçoit l'Invitation dans aucune donnée (test de fuite)
- [ ] Ouvrir l'Invitation puis choisir son Nom de Membre fait entrer dans le Monde
- [ ] Rouvrir l'Invitation quand on est déjà Membre mène au Monde, sans erreur ni doublon
- [ ] Un Nom de Membre déjà pris (casse ignorée) est refusé, à l'entrée comme au changement
- [ ] Un Membre change son Nom de Membre
- [ ] La liste des Membres affiche Nom de Membre, nom et avatar
