# 03 : Connexion Discord

**What to build:** on se connecte à Entremondes par Discord, seul fournisseur. La toute première personne à se connecter (le développeur) ouvre un compte sans Invitation. Ensuite, la connexion Discord refuse d'ouvrir un compte à qui n'a pas d'Invitation valide en attente. Le jeton d'Invitation, déposé avant le passage par Discord, survit à l'aller-retour OAuth, pour que la personne invitée arrive dans le Monde. Le nom d'affichage et l'avatar Discord sont repris à chaque connexion. On reste connecté d'une visite à l'autre et on peut se déconnecter. L'adresse publique et l'URL de redirection Discord ne vivent que dans la configuration.

Ready-for-human : il faut créer l'application Discord (identifiants, URL de redirection) et essayer la connexion avec de vrais comptes.

Source : spec, stories 1 à 3, 9 à 11, 128 ; module 5 ; ticket wayfinder 04.

**Blocked by:** 02

**Status:** ready-for-human

- [ ] Le premier compte s'ouvre sans Invitation
- [ ] Sans Invitation valide en attente, l'ouverture d'un compte est refusée (testé au niveau du hook)
- [ ] Une personne invitée passe par Discord et arrive dans le Monde pour choisir son Nom de Membre
- [ ] Le nom et l'avatar Discord sont mis à jour à chaque connexion
- [ ] La session persiste ; la déconnexion fonctionne
- [ ] Aucune adresse publique n'est écrite dans le code (`ORIGIN` et l'URL de redirection viennent de la configuration)
- [ ] Connexion vérifiée à la main avec un vrai compte Discord
