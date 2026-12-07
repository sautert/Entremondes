# 12 : Illustration

**What to build:** un Membre donne une Illustration à une Fiche ; elle est réduite à l'envoi (taille maximale, WebP) pour se charger vite même sur téléphone, et s'affiche sur la page de la Fiche. Elle partage la Visibilité de sa Fiche : une route la sert après avoir vérifié la Visibilité, avec `Cache-Control: private`, et une Illustration invisible donne la même 404 qu'une adresse inexistante. Son adresse change à chaque nouvelle Illustration et à chaque changement de Visibilité de la Fiche. Le fichier, sur disque hors du dossier public et à nom aléatoire, n'est jamais effacé tant qu'une Version le cite.

Source : spec, stories 41, 42, 46 ; module 6 ; ADR 0003.

**Blocked by:** 05

**Status:** done

- [x] Envoyer, remplacer et retirer l'Illustration d'une Fiche ; réduction en WebP
- [x] Route qui vérifie la Visibilité ; 404 identique pour invisible et inexistant
- [x] `Cache-Control: private`
- [x] L'adresse change avec une nouvelle Illustration et avec la Visibilité de la Fiche
- [x] Une ancienne Illustration citée par une Version reste sur le disque
- [x] Parcours Playwright : 404 d'une Illustration invisible et en-tête `Cache-Control`

## Comments

- Fait. L'adresse est `/mondes/<Monde>/fiches/<Fiche>/illustration/<adresse>`, où l'adresse, aléatoire, est gardée par la Version : reprise tant que ni le fichier ni la Visibilité ne changent, nouvelle sinon (même en revenant à une Visibilité d'avant) ; une adresse périmée donne la même 404. Le cas du Membre retiré viendra avec le ticket 17. Le dossier vient de `ILLUSTRATIONS_DIR`. Le dossier des Illustrations n'offre aucune suppression : un fichier reste donc tant qu'une Version le cite (l'Historique, ticket 15, pourra le vérifier en restaurant). La production doit fixer `BODY_SIZE_LIMIT` (512K par défaut avec adapter-node) : à reprendre dans le ticket 21.
