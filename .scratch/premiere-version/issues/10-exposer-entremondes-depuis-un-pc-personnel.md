# Exposer Entremondes depuis un PC personnel

Type: research
Status: resolved
Blocked by:

## Question

Comment rendre Entremondes, qui tourne sur le PC du développeur (Windows avec WSL2), joignable depuis chez eux par une poignée d'amis, sans serveur, sans ouvrir de port sur la box et avec un budget quasi nul ?

À couvrir, avec sources primaires :

- Les tunnels possibles (Cloudflare Tunnel, Tailscale Funnel, ngrok, autres) : gratuité réelle et ses limites, adresse publique **stable** (indispensable pour l'URL de redirection de la connexion Discord OAuth2), HTTPS, besoin ou non d'un nom de domaine à soi.
- Le fonctionnement avec WSL2 : faire tourner l'application et le tunnel dans WSL ou sous Windows, démarrage automatique quand le PC s'allume, ce qui se passe quand WSL s'arrête ou que le PC se met en veille.
- La sécurité : ce que le tunnel expose, et ce qu'il voit du trafic (le TLS est-il terminé chez le fournisseur ?).
- Les conséquences pour la suite : sauvegardes d'un SQLite sur un PC personnel, et facilité de déménager plus tard vers un vrai serveur.

Livrable : un comparatif court avec une recommandation argumentée, pas une décision (elle se prend dans [Choisir la pile technique](05-choisir-la-pile-technique.md)).

## Answer

Recommandation pour démarrer à 0 € : Tailscale Funnel, avec l'application et `tailscaled` sous systemd dans une distribution WSL dédiée, lancée au démarrage par une tâche planifiée Windows. Funnel donne une adresse HTTPS stable en `ts.net` sans domaine, ce que demande la redirection Discord. Il termine le TLS sur le PC et ne demande rien aux amis. Il est toutefois en bêta, avec des plafonds de bande passante non publiés, et son adresse ne suivra pas un déménagement. Si une dizaine d'euros par an est acceptable, Cloudflare Tunnel avec un domaine à soi est l'option la plus durable, mais Cloudflare y voit le trafic en clair.

Détail : [research/10-exposer-entremondes-depuis-un-pc-personnel.md](../research/10-exposer-entremondes-depuis-un-pc-personnel.md)
