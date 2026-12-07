# 12 : Illustration

**What to build:** un Membre donne une Illustration à une Fiche ; elle est réduite à l'envoi (taille maximale, WebP) pour se charger vite même sur téléphone, et s'affiche sur la page de la Fiche. Elle partage la Visibilité de sa Fiche : une route la sert après avoir vérifié la Visibilité, avec `Cache-Control: private`, et une Illustration invisible donne la même 404 qu'une adresse inexistante. Son adresse change à chaque nouvelle Illustration et à chaque changement de Visibilité de la Fiche. Le fichier, sur disque hors du dossier public et à nom aléatoire, n'est jamais effacé tant qu'une Version le cite.

Source : spec, stories 41, 42, 46 ; module 6 ; ADR 0003.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] Envoyer, remplacer et retirer l'Illustration d'une Fiche ; réduction en WebP
- [ ] Route qui vérifie la Visibilité ; 404 identique pour invisible et inexistant
- [ ] `Cache-Control: private`
- [ ] L'adresse change avec une nouvelle Illustration et avec la Visibilité de la Fiche
- [ ] Une ancienne Illustration citée par une Version reste sur le disque
- [ ] Parcours Playwright : 404 d'une Illustration invisible et en-tête `Cache-Control`
