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

## Sur le PC

Entremondes tourne sous systemd dans une distribution WSL dédiée et Tailscale Funnel le rend
joignable (ADR 0003). Tout vit dans `ENTREMONDES_HOME` (par défaut `~/entremondes`) :

```
shared/.env            la configuration de production (voir .env.example)
data/                  la base et les Illustrations (chemins absolus dans shared/.env)
releases/<livraison>/  les trois dernières livraisons construites par npm run deploy
current                lien vers la livraison servie
deploiements.json      les déploiements réussis, pour npm run rollback
systemd/               les unités préparées par npm run units
```

L'adresse publique n'est écrite que dans `ORIGIN` (`shared/.env`) et dans l'URL de
redirection déclarée chez Discord : passer à Cloudflare Tunnel ne touche pas au code.

### Installation

À la main, une fois, puis l'assistant fait le reste :

1. Dans PowerShell, créer la distribution : `wsl --install -d Ubuntu --name Entremondes`.
2. Dans la distribution, activer systemd : `[boot]` puis `systemd=true` dans
   `/etc/wsl.conf`, puis `wsl --terminate Entremondes` depuis PowerShell et rouvrir.
3. Installer git et Node 24 ou plus, puis cloner le dépôt (par exemple dans
   `~/entremondes-source`).
4. Depuis le clone : `ops/install-wizard.sh`. Il écrit `shared/.env`, branche Tailscale et
   Funnel, l'application et le webhook Discord, la règle sudo du déploiement, les unités
   systemd, fait le premier déploiement, donne la tâche Windows qui allume la distribution
   à l'ouverture de session (pas avant : il faut ouvrir sa session Windows) et la garde
   allumée, puis vérifie le tout. On peut le relancer : il garde les valeurs déjà saisies.

### Unités systemd : `npm run units`

Remplit les modèles de `ops/systemd/` et les écrit dans `ENTREMONDES_HOME/systemd/`, à
copier dans `/etc/systemd/system/` :

- `entremondes.service` : démarre avec la distribution et redémarre après une panne
  (`Restart=on-failure`). S'il retombe 5 fois en 10 minutes, systemd abandonne.
- `entremondes-backup.timer` : `npm run backup` chaque jour à 5 h ; `Persistent=true` la
  rattrape au démarrage si le PC était éteint.
- `entremondes-alert@.service` : l'alerte Discord (`DISCORD_WEBHOOK_URL`, un salon privé),
  lancée quand la sauvegarde échoue ou que le service est abandonné.

Journaux : `journalctl -u entremondes`, `journalctl -u entremondes-backup`.

### Déployer : `npm run deploy`

Jamais pendant une séance. Depuis le clone, sur le commit à déployer :

1. build dans `releases/<date>_<commit>/` (`npm ci`, `npm run build`), pendant que la
   livraison en place tourne encore : si le build échoue, rien d'autre ne change ;
2. arrêt du service, puis sauvegarde d'avant déploiement dans
   `BACKUP_DIR/avant-deploiement/`, hors rotation : une sauvegarde quotidienne du même jour
   ne l'efface pas. Prise service arrêté, rien ne s'écrit plus après elle ;
3. migrations Drizzle, bascule du lien `current`, redémarrage.

Si la sauvegarde ou les migrations échouent, la base d'avant est remise et la livraison en
place redémarre. Seules les trois dernières livraisons sont gardées. Les copies d'avant
déploiement ne sont jamais effacées.

### Revenir en arrière : `npm run rollback`

Remet la livraison d'avant le dernier déploiement et la base sauvegardée juste avant lui. Ce
qui a été écrit depuis le déploiement est perdu. On peut remonter plusieurs déploiements,
tant que leur livraison est encore dans `releases/`.

### L'état : `npm run status`

Affiche l'état du service et sa livraison, celui du tunnel (Funnel ouvert et menant au port
d'Entremondes) et la date de la dernière sauvegarde réussie. Code de sortie non nul si l'un
des trois demande à être regardé (sauvegarde de plus de 48 h comprise).
