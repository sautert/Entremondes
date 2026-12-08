# Exploitation

Des scripts hors de l'application, lancés depuis la racine du dépôt. Ils lisent leurs
variables dans l'environnement ou dans `.env` (voir `.env.example`).

## Sauvegarde : `npm run backup`

Copie la base (`DATABASE_URL`) et le dossier des Illustrations (`ILLUSTRATIONS_DIR`) vers
`BACKUP_DIR`, un dossier Windows hors de WSL (`/mnt/c/...`) :

- `base/entremondes-AAAA-MM-JJ_HH-MM-SS.db` : une copie cohérente par `VACUUM INTO`, même
  pendant que l'application tourne, vérifiée par `PRAGMA integrity_check`. On garde la
  dernière copie de chacun des 7 derniers jours qui en ont une, et de chacune des 4
  dernières semaines (du lundi au dimanche) qui en ont une. Les autres sont effacées.
- `illustrations/` : le dossier des Illustrations en miroir. Rien n'y est effacé.

En cas d'échec (base abîmée, dossier des Illustrations introuvable…), aucune copie de la
base n'est gardée ni effacée, et le code de sortie est non nul.

## Vérifier une restauration : `npm run restore:check -- [copie] [--check]`

Démarre Entremondes en local (http://localhost:4180) sur une copie de sauvegarde, par
défaut la plus récente de `BACKUP_DIR`, avec la connexion de test. La sauvegarde n'est pas
touchée : le script travaille sur une copie dans un dossier temporaire, effacé à l'arrêt.

Il affiche ce que contient la copie (Mondes, Membres, Fiches…), signale les Illustrations
citées mais absentes du miroir, puis se connecte lui-même en test.

Dans la copie de travail seulement, les personnes fictives de la connexion de test prêtent
leur nom aux vrais comptes : Camille au compte MJ du plus de Mondes, puis Léa, Tom et Sam
aux suivants. Le script affiche qui est qui (« Camille → MJ « Folar » dans … ») : se
connecter en test sous ce nom ouvre la session de ce compte, qui voit ses Mondes tels
qu'ils ont été sauvegardés. Le script vérifie lui-même que l'accueil les liste. Avec `--check`, il
s'arrête là ; sinon il laisse l'application ouverte jusqu'à Ctrl-C. Il utilise le build de
`build/` tel quel (sa date s'affiche), construit seulement s'il manque : refaire
`npm run build` pour vérifier le code actuel.

À faire à la mise en service, puis tous les trois mois.
