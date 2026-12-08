# 21 : Service, tunnel et déploiement

**What to build:** Entremondes démarre seul avec le PC et redémarre après une panne (service systemd avec `Restart=on-failure` dans une distribution WSL dédiée), exposé par Tailscale Funnel. Un timer `Persistent=true` lance la sauvegarde du ticket 20 chaque jour et la rattrape au démarrage si elle a été manquée. Une seule commande déploie : sauvegarde, build dans un dossier propre à la version, migrations, bascule, redémarrage ; on peut revenir à la version précédente et restaurer la sauvegarde d'avant déploiement. Une commande `status` affiche l'état du service, celui du tunnel et la date de la dernière sauvegarde réussie. Un webhook Discord envoie un message privé quand une sauvegarde échoue ou que le service tombe pour de bon. L'adresse publique ne vit que dans la configuration.

L'installation sur le PC (distribution WSL, Tailscale, Funnel, secrets) se fait à la main : prévoir un assistant `/wizard` pour cette étape.

Source : spec, stories 121 à 126, 128 ; module 9 ; ADR 0003 ; ticket wayfinder 11.

**Blocked by:** 03, 20

**Status:** done

- [x] Unités systemd du service et du timer de sauvegarde
- [x] Commande de déploiement et retour arrière
- [x] Commande `status`
- [x] Webhook Discord sur échec de sauvegarde ou panne durable
- [x] Aucune adresse publique dans le code
- [x] Étapes manuelles d'installation décrites (ou assistant fourni)

## Comments

- Revue du ticket 20 : `npm run backup` range ses copies dans `BACKUP_DIR/base/` et la rotation ne garde que la dernière copie de chaque jour. Une sauvegarde rattrapée par le timer après un déploiement, le même jour, effacerait donc la copie d'avant déploiement (et celle qui reste serait déjà migrée). La copie d'avant déploiement doit être rangée à part, hors rotation. `latestCopy(BACKUP_DIR)` (ops/backup.ts) donne la date de la dernière sauvegarde réussie pour `status` ; `npm run backup` rend un code non nul en cas d'échec, pour le webhook.
- Implémentation : le déploiement construit d'abord (service encore en marche), puis arrête le service avant la sauvegarde d'avant déploiement, et non avant le build comme dans l'ordre du ticket : rien ne s'écrit entre la sauvegarde et les migrations, et un build raté ne coupe pas le service. Les copies d'avant déploiement vont dans `BACKUP_DIR/avant-deploiement/`, hors rotation. Non vérifié sur le vrai PC : unités systemd (pas de systemd ici), sortie réelle de `tailscale funnel status`, tâche Windows de l'assistant.
