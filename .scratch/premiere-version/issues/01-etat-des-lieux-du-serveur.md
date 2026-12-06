# État des lieux du serveur de l'ami

Type: task
Status: resolved
Blocked by:

## Question

Que peut-on faire tourner sur le petit serveur Linux de l'ami, et dans quelles conditions ? Le choix de la pile et le plan d'exploitation en dépendent.

Checklist pour toi (avec ton ami) :

- [ ] Distribution et version de Linux ; processeur, RAM, espace disque libre.
- [ ] Ce qui tourne déjà dessus (autres sites, base de données, Docker ?).
- [ ] Docker / Docker Compose disponible ou installable ?
- [ ] Un reverse proxy est-il déjà en place (nginx, Caddy, Traefik) ?
- [ ] Nom de domaine ou sous-domaine utilisable ; HTTPS déjà géré ?
- [ ] Quel accès auras-tu (SSH, sudo, compte dédié) ?
- [ ] Des sauvegardes existent-elles déjà sur ce serveur ?
- [ ] Contraintes de ton ami (ressources, ports, ce qu'il ne veut pas voir installé).

## Answer

Écarté (hors périmètre) le 2026-12-06 : l'ami n'a plus de serveur pour l'instant. La première version tournera sur le PC du développeur, rendu joignable par le groupe ; voir [Exposer Entremondes depuis un PC personnel](10-exposer-entremondes-depuis-un-pc-personnel.md). À rouvrir si un hébergement réapparaît.
