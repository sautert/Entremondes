# 20 : Sauvegarde et restauration de vérification

**What to build:** une commande de sauvegarde fait une copie cohérente de la base par `VACUUM INTO`, la vérifie par `PRAGMA integrity_check`, et copie le dossier des Illustrations vers un dossier Windows hors de WSL. Elle garde 7 copies quotidiennes et 4 hebdomadaires. Un script démarre Entremondes en local sur une copie de sauvegarde, avec la connexion de test, pour vérifier qu'une restauration marche vraiment. Ce script sert de test.

Source : spec, stories 122 (sans le timer), 127 ; module 9 ; ticket wayfinder 11.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Sauvegarde cohérente vérifiée par contrôle d'intégrité ; échec signalé par un code de sortie non nul
- [ ] Copie des Illustrations
- [ ] Rotation 7 quotidiennes + 4 hebdomadaires
- [ ] Le script de restauration démarre sur une copie et permet de se connecter en test
