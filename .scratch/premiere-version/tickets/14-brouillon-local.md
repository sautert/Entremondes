# 14 : Brouillon local

**What to build:** le texte en cours d'un Membre est gardé dans son navigateur (par Monde et par élément, avec la Version de départ). Après un plantage ou une coupure, il est proposé à la réouverture, puis soumis à la même détection de Conflit à l'enregistrement. Rien n'est publié tant que le Membre n'a pas enregistré. Le brouillon est effacé quand l'enregistrement réussit. Ce ticket prévoit aussi un moyen d'effacer tous les brouillons d'un Monde, dont le ticket 17 se servira au retrait d'un Membre.

Source : spec, stories 104, 105 ; module 7.

**Blocked by:** 13

**Status:** ready-for-agent

- [ ] Le brouillon est gardé pendant la frappe et proposé à la réouverture
- [ ] Un brouillon retrouvé passe par la détection de Conflit
- [ ] Le brouillon est effacé après un enregistrement réussi
- [ ] On peut effacer tous les brouillons d'un Monde
- [ ] Parcours Playwright : brouillon retrouvé après rechargement
