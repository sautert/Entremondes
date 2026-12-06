# Une seule application Node sur le PC, exposée par Tailscale Funnel

Entremondes est **une seule application SvelteKit 3** (`adapter-node`) écrite en TypeScript. Ses données sont dans **un fichier SQLite** (Drizzle, `better-sqlite3`) et ses Illustrations dans un dossier du disque. Elle tourne **sous systemd dans une distribution WSL dédiée** du PC du développeur, et **Tailscale Funnel** la rend joignable par le groupe. Il n'y a ni Docker, ni reverse proxy, ni PostgreSQL. Le groupe a fait ce choix parce qu'il n'y a pas de serveur et que le budget est quasi nul : quelques amis, un seul écrivain à la fois, rien à administrer. Funnel donne gratuitement une adresse HTTPS stable, dont la connexion Discord a besoin, et termine le TLS sur le PC. Déménager revient à copier un dossier de build, un fichier SQLite et le dossier des Illustrations.

## Considered Options

- **React Router (mode framework)** : écarté. Il demande plus de concepts que SvelteKit à un développeur qui vient du PHP, et son seul avantage était que les agents le connaissent mieux.
- **Cloudflare Tunnel avec un domaine à soi (~10 €/an)** : **c'est la suite prévue**, pas un rejet. On y passera si Funnel déçoit (c'est une bêta, avec des plafonds de bande passante non publiés : à surveiller quand on enverra des Illustrations) ou au moment de déménager vers un vrai serveur, puisque l'adresse en `ts.net` est liée à la machine. La contrepartie : Cloudflare termine le TLS et voit le trafic.
- **Docker Compose + Caddy** : écarté pour la première version. Funnel fait déjà le HTTPS, et Docker sous WSL ajouterait un moteur à faire tourner et un sujet de plus à apprendre.
- **PostgreSQL, Prisma** : écartés. Un service de plus pour rien à cette échelle, et Prisma est en pleine transition vers sa v8.

## Consequences

- **L'adresse publique n'est jamais codée en dur.** Elle n'existe qu'à deux endroits : la variable `ORIGIN` et l'URL de redirection déclarée chez Discord. Passer à Cloudflare se fait alors sans toucher au code : régler `ORIGIN`, mettre à jour l'URL de redirection Discord, changer de tunnel et prévenir les amis que l'adresse change.
- Entremondes n'est joignable que quand le PC est allumé.
- Les Illustrations passent par Node (pas de `X-Accel-Redirect`), parce que chacune doit d'abord passer le contrôle de Visibilité.
