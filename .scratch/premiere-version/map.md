# Entremondes : première version

Label: wayfinder:map

## Destination

Une spec de la **première version utilisable** d'Entremondes, prête pour `/to-spec` → `/to-tickets` → `/implement` : celle avec laquelle le groupe peut réellement jouer. Tout ce qui va au-delà est hors périmètre.

## Notes

- **Domaine** : outil de worldbuilding web pour un groupe d'amis qui joue à un jeu de rôle sur Discord. Vocabulaire dans `GLOSSARY.md` (Monde, Membre, MJ, Fiche, Type, Alias, Illustration, Note, Mention, Relation, Fusion, Visibilité, Passage restreint) ; s'y tenir.
- **Langue** : conversation, carte, tickets, glossaire et ADR en français ; code en anglais, avec les équivalents donnés par le glossaire.
- **Skills** : pour tout ticket de discussion, appeler `grilling` et `domain-modeling`.
- **Développeur** : seul, avec des agents, au rythme d'un projet perso, sans échéance. Bagage PHP/JS, notions de TypeScript, envie d'apprendre : la pile sera en **TypeScript**.
- **Hébergement** : le PC du développeur (Windows + WSL2), très souvent allumé, rendu joignable par le groupe sans serveur (tunnel) ; Entremondes n'est accessible que quand ce PC est allumé, ce qui est accepté. Budget quasi nul. Doit pouvoir déménager plus tard vers un vrai serveur.
- **Usage** : écriture sur PC, entre les séances et pendant (on joue via Discord). Sur téléphone : consulter et rechercher, pas forcément écrire.
- **Décisions de cadrage déjà prises** (session de cadrage du 2026-12-06) :
  - Une Fiche a un Type, choisi dans une liste de départ que le Monde peut enrichir ; elle a des Alias et une Illustration facultative.
  - Une Note est un document libre relié aux Fiches **uniquement par ses Mentions** ; la page d'une Fiche liste les Notes qui la mentionnent. Un événement important peut devenir une Fiche de Type Événement.
  - Une Relation est orientée, relie deux Fiches de Types quelconques, porte un libellé libre et un libellé inverse facultatif.
  - Plusieurs Mondes, chacun avec ses Membres. Le créateur est MJ, peut nommer d'autres MJ ou céder sa place ; un Monde a toujours au moins un MJ.
  - Visibilité à trois niveaux (moi et le MJ / Membres choisis et le MJ / tout le Monde) sur les Fiches, Notes, Relations **et passages** d'un texte. Rien n'est caché au MJ. Défaut : tout le Monde.
  - Façon wiki : tout Membre qui voit quelque chose peut le modifier ; historique des modifications pour revenir en arrière.
  - Les suggestions `@` ne proposent jamais une Fiche invisible pour le lecteur (doublon accepté, résolu par Fusion). Une Mention vers une Fiche invisible s'affiche en texte sans lien ; une Relation n'apparaît que si ses deux extrémités et elle-même sont visibles.
  - Page d'une Fiche : texte, Alias, Relations dans les deux sens, Notes qui la mentionnent ; recherche globale rapide.
  - Fusion réservée au MJ.
  - C'est le serveur qui applique la Visibilité, pas seulement l'interface.

## Decisions so far

<!-- une ligne par ticket résolu : gist + lien -->
- [Éditeurs de texte capables de Mentions et de passages restreints](issues/03-editeurs-de-texte-riche.md) : Tiptap 3 recommandé (JSON ProseMirror filtrable côté serveur, Mention officielle) ; passages cachés remplacés par des nœuds opaques réinjectés à l'enregistrement ; pas d'édition simultanée Yjs en première version.
- [Connexion et invitation des Membres](issues/04-connexion-et-invitation-des-membres.md) : connexion Discord seule ; compte ouvert seulement par Invitation (lien unique par Monde, partagé et remplaçable par le MJ, entrée directe) ; Nom de Membre choisi par Monde ; connexion de test active seulement en local.
- [Options de pile TypeScript auto-hébergée](issues/02-options-de-pile-typescript.md) : comparatif ; recommandation retenue, sauf le lien magique, Docker et Caddy, dans « Choisir la pile technique » : SvelteKit (`adapter-node`) + SQLite/Drizzle + Better Auth (Discord, lien magique), Illustrations sur disque servies par une route qui vérifie la Visibilité, Caddy + Docker Compose ; alternative React Router.
- [Écrire et lire un passage restreint](issues/06-ecrire-et-lire-un-passage-restreint.md) : restreindre par bulle sur la sélection **et** par commande `/` ; au niveau du paragraphe ; aucune trace pour qui ne voit pas ; une Mention affiche le nom de la Fiche.
- [Modifications simultanées d'une même Fiche](issues/08-modifications-simultanees.md) : pas de temps réel ni de verrou ; Conflit détecté à l'enregistrement, élément par élément (un passage invisible n'en crée jamais), écran « reprendre / garder la mienne », bandeau de présence, brouillon local ; voir [ADR 0002](../../docs/adr/0002-pas-d-edition-simultanee-en-temps-reel.md).
- [Exposer Entremondes depuis un PC personnel](issues/10-exposer-entremondes-depuis-un-pc-personnel.md) : comparatif ; recommandation retenue dans « Choisir la pile technique » : Tailscale Funnel (gratuit, adresse `ts.net` stable, TLS terminé sur le PC, mais en bêta), application et tunnel sous systemd dans une distribution WSL dédiée, sauvegarde `VACUUM INTO` hors de WSL ; Cloudflare Tunnel + domaine à soi si ~10 €/an est acceptable (adresse qui survit à un déménagement).
- [Choisir la pile technique](issues/05-choisir-la-pile-technique.md) : SvelteKit 3 + SQLite/Drizzle + Better Auth (Discord seul) + Tiptap 3, en un seul processus Node sous systemd dans WSL, exposé par Tailscale Funnel, avec Cloudflare Tunnel et un domaine comme suite prévue ; Illustrations sur disque réduites par `sharp` ; pas de Docker ni de Caddy ; voir [ADR 0003](../../docs/adr/0003-une-application-node-sur-le-pc-exposee-par-tailscale-funnel.md).
- [Garantir la Visibilité côté serveur](issues/07-garantir-la-visibilite-cote-serveur.md) : aucune trace même dans les données (ancrage par paragraphes, pas de nœud opaque) ; une seule porte filtrée et des tests de fuite ; Visibilité modifiable par quiconque voit, relative à l'Auteur ; recherche et Mentions par segment ; historique à la règle la plus stricte ; suppression douce ; voir [ADR 0004](../../docs/adr/0004-la-visibilite-appliquee-par-une-seule-porte-sans-trace-dans-les-donnees.md).
- [Ce que devient une Fiche fusionnée](issues/09-ce-que-devient-une-fiche-fusionnee.md) : le MJ choisit la Fiche gardée, qui garde son identité ; la Fusion n'élargit jamais rien (texte en passage restreint, Relations par intersection, Alias et Illustration seulement sans élargissement, Mentions résolues pour qui voyait les deux) et elle est refusée si un Auteur en serait exclu ; pas de « défaire », mais un aperçu et une version d'historique ; voir [ADR 0005](../../docs/adr/0005-une-fusion-n-elargit-jamais-la-visibilite.md).
- [Exploiter Entremondes sur le PC](issues/11-exploiter-entremondes-sur-le-pc.md) : sauvegarde quotidienne et avant chaque mise à jour, par `VACUUM INTO` hors de WSL mais pas hors du PC (risque accepté), restauration testée tous les trois mois ; déploiement à la main hors séance, migrations vers l'avant seulement, retour arrière par la sauvegarde ; indisponibilité acceptée sans page de maintenance ; webhook Discord sur échec de sauvegarde ou panne ; bascule vers Cloudflare sur quatre signes précis.
- [Découper la première version](issues/12-decouper-la-premiere-version.md) : tout ce qui est décidé entre, sauf la Fusion, la gestion des MJ (un seul MJ par Monde, son créateur ; le vrai Monde est créé par le MJ du jeu), le départ volontaire, la suppression d'un Monde, renommer ou supprimer un Type, la comparaison de versions, le vidage de la corbeille et le bandeau de présence ; s'y ajoutent le retrait d'un Membre par le MJ et des listes des Fiches (par Type) et des Notes (par date) ; sans Fusion, un doublon se supprime en douceur.
- [Ce que trouve la recherche](issues/13-ce-que-trouve-la-recherche.md) : noms, Alias, textes des Fiches et des Notes (ni Relations, ni supprimés, ni anciennes versions) ; préfixe, sans casse ni accents, tous les mots, pas de tolérance aux fautes ; Fiches (nom > Alias > texte) puis Notes, extrait tiré du seul segment trouvé ; champ d'en-tête et raccourci, liste déroulante puis page de résultats, même correspondance que `@` ; Monde courant ; Mentions sous leur nom figé.
- [Consulter Entremondes sur téléphone](issues/14-consulter-sur-telephone.md) : accueil = grand champ de recherche avec les récents, bouton de recherche flottant partout, changement de Monde par l’en-tête (variante B) ; page d’une Fiche avec l’Illustration en tête puis Texte, Relations, Notes en blocs repliables (variante A) ; sur téléphone, seule la correction du texte d’une Fiche ou d’une Note, Passages restreints visibles compris, et ajout d’un nouveau Passage restreint ; lever ou changer une restriction existante, la Visibilité et la création restent sur ordinateur.
- [Historique des modifications et corbeille du MJ](issues/15-historique-et-corbeille.md) : toutes les Versions gardées sans regroupement (anciennes Illustrations comprises ; extrémités d'une Relation fixes) ; historique par bouton (menu pour une Relation) : qui, quand, éléments changés, consultation puis restauration de la Version entière, sur ordinateur seulement ; suppression par quiconque voit, « Annuler » quelques secondes, puis Corbeille réservée au MJ, sans trace pour les Membres ; une Fiche restaurée revient intacte avec ses Relations, et ses Mentions redeviennent des liens.
- [Retirer un Membre d'un Monde](issues/16-depart-d-un-membre.md) : mise à l'écart, pas effacement (**Membre retiré**) ; ses contenus et Visibilités restent tels quels (« Léa (retirée) et le MJ », sans effet dans les « Membres choisis ») ; effet immédiat, brouillons effacés ; Nom de Membre affiché « (retiré) » et réservé ; l'Invitation lui est refusée, seul le MJ le réintègre et il retrouve tout.

## Not yet specified

<!-- vide : tout le flou a été traité ; la carte est terminée (le 2026-12-07) -->

## Out of scope

- **Import des anciennes notes HTML** des sessions précédentes : on les incorporera plus tard, dans un autre chantier.
- **Vue en graphe** des Relations : les liens cliquables suffisent pour la première version.
- **Plusieurs images par Fiche** (galerie) : une seule Illustration pour la première version.
- **Écriture confortable sur téléphone** : la consultation seulement.
- **Autres moyens de connexion** (lien magique, mot de passe) : Discord suffit au groupe ; à rouvrir si un ami sans Discord arrive (voir [Connexion et invitation des Membres](issues/04-connexion-et-invitation-des-membres.md)).
- **Héberger sur le serveur d'un ami** : l'ami n'a plus de serveur pour l'instant ; la première version tourne sur le PC du développeur. À rouvrir si un hébergement réapparaît (voir [État des lieux du serveur de l'ami](issues/01-etat-des-lieux-du-serveur.md)).
- **Sauvegarde hors du PC** et **page de maintenance** quand Entremondes est indisponible : elles viendront avec un hébergement sur serveur (voir [Exploiter Entremondes sur le PC](issues/11-exploiter-entremondes-sur-le-pc.md)).
- **Fusion** des Fiches : les doublons restent lisibles et se suppriment en douceur ; la décision de [Ce que devient une Fiche fusionnée](issues/09-ce-que-devient-une-fiche-fusionnee.md) reste valable pour plus tard (voir [Découper la première version](issues/12-decouper-la-premiere-version.md)).
- **Gestion des MJ et vie d'un Monde** (nommer d'autres MJ, céder la place, quitter un Monde de soi-même, supprimer un Monde) : un seul MJ par Monde, son créateur ; une panne se répare à la main dans la base (voir [Découper la première version](issues/12-decouper-la-premiere-version.md)).
- **Renommer ou supprimer un Type**, **comparer deux versions** de l'historique, **vider la corbeille** pour de bon, **bandeau de présence** : confort repoussé à une version suivante (voir [Découper la première version](issues/12-decouper-la-premiere-version.md)).
