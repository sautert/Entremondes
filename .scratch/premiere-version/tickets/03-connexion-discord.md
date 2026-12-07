# 03 : Connexion Discord

**What to build:** on se connecte à Entremondes par Discord, seul fournisseur. La toute première personne à se connecter (le développeur) ouvre un compte sans Invitation. Ensuite, la connexion Discord refuse d'ouvrir un compte à qui n'a pas d'Invitation valide en attente. Le jeton d'Invitation, déposé avant le passage par Discord, survit à l'aller-retour OAuth, pour que la personne invitée arrive dans le Monde. Le nom d'affichage et l'avatar Discord sont repris à chaque connexion. On reste connecté d'une visite à l'autre et on peut se déconnecter. L'adresse publique et l'URL de redirection Discord ne vivent que dans la configuration.

Ready-for-human : il faut créer l'application Discord (identifiants, URL de redirection) et essayer la connexion avec de vrais comptes.

Source : spec, stories 1 à 3, 9 à 11, 128 ; module 5 ; ticket wayfinder 04.

**Blocked by:** 02

**Status:** ready-for-human

- [x] Le premier compte s'ouvre sans Invitation
- [x] Sans Invitation valide en attente, l'ouverture d'un compte est refusée (testé au niveau du hook)
- [x] Une personne invitée passe par Discord et arrive dans le Monde pour choisir son Nom de Membre
- [x] Le nom et l'avatar Discord sont mis à jour à chaque connexion
- [x] La session persiste ; la déconnexion fonctionne
- [x] Aucune adresse publique n'est écrite dans le code (`ORIGIN` et l'URL de redirection viennent de la configuration)
- [x] Connexion vérifiée à la main avec un vrai compte Discord

## Comments

- 2026-12-07 : implémenté. Reste la partie humaine :
  1. Créer l'application sur https://discord.com/developers/applications, rubrique OAuth2 : déclarer l'URL de redirection `<ORIGIN>/api/auth/callback/discord` (en local `http://localhost:5173/api/auth/callback/discord`), puis copier l'identifiant et le secret dans `DISCORD_CLIENT_ID` et `DISCORD_CLIENT_SECRET` (voir `.env.example`).
  2. **Se connecter en premier, avant de partager l'adresse publique** : tant qu'aucun compte Discord n'existe, la première personne qui arrive ouvre un compte sans Invitation.
  3. Se connecter avec son propre compte (premier compte, sans Invitation), créer un Monde, puis faire entrer un second vrai compte par l'Invitation ; vérifier qu'un troisième compte sans Invitation est refusé.
  - Choix faits : sans `DISCORD_CLIENT_ID`/`DISCORD_CLIENT_SECRET`, la connexion Discord n'est pas proposée (pratique en local et pour les parcours Playwright ; en production, il faut donc les poser). Seule la portée `identify` est demandée (pas d'e-mail ; une adresse `<id Discord>@discord.invalid` en tient lieu pour Better Auth). Les personnes fictives de la connexion de test ne comptent pas comme « premier compte ». La session dure 30 jours, prolongée chaque jour d'usage.
- 2026-12-07 : vérifié à la main avec de vrais comptes Discord, en local : le premier compte (MJ) s'ouvre sans Invitation, un second entre par l'Invitation, un troisième sans Invitation est refusé.
