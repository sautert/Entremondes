# 21 : Service, tunnel et déploiement

**What to build:** Entremondes démarre seul avec le PC et redémarre après une panne (service systemd avec `Restart=on-failure` dans une distribution WSL dédiée), exposé par Tailscale Funnel. Un timer `Persistent=true` lance la sauvegarde du ticket 20 chaque jour et la rattrape au démarrage si elle a été manquée. Une seule commande déploie : sauvegarde, build dans un dossier propre à la version, migrations, bascule, redémarrage ; on peut revenir à la version précédente et restaurer la sauvegarde d'avant déploiement. Une commande `status` affiche l'état du service, celui du tunnel et la date de la dernière sauvegarde réussie. Un webhook Discord envoie un message privé quand une sauvegarde échoue ou que le service tombe pour de bon. L'adresse publique ne vit que dans la configuration.

L'installation sur le PC (distribution WSL, Tailscale, Funnel, secrets) se fait à la main : prévoir un assistant `/wizard` pour cette étape.

Source : spec, stories 121 à 126, 128 ; module 9 ; ADR 0003 ; ticket wayfinder 11.

**Blocked by:** 03, 20

**Status:** ready-for-agent

- [ ] Unités systemd du service et du timer de sauvegarde
- [ ] Commande de déploiement et retour arrière
- [ ] Commande `status`
- [ ] Webhook Discord sur échec de sauvegarde ou panne durable
- [ ] Aucune adresse publique dans le code
- [ ] Étapes manuelles d'installation décrites (ou assistant fourni)
