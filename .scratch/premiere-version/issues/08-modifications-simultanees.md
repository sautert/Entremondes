# Modifications simultanées d'une même Fiche

Type: grilling
Status: resolved
Blocked by: 03

## Question

Que se passe-t-il quand deux Membres modifient la même Fiche ou la même Note en même temps, pendant une séance par exemple ? Dernier enregistrement gagnant, avertissement de conflit, verrou, ou édition collaborative en temps réel ?

## Answer

Décidé en discussion le 2026-12-06. En séance, chacun prend surtout ses propres notes : deux Membres modifient rarement le même texte au même moment.

1. **Pas d'édition en temps réel ni de verrou.** Entremondes repère le **Conflit** à l'enregistrement : si quelqu'un a enregistré depuis que tu as ouvert le texte, rien n'est écrasé sans que tu l'aies choisi. Chaque enregistrement entre dans l'historique. Voir [ADR 0002](../../../docs/adr/0002-pas-d-edition-simultanee-en-temps-reel.md).
2. **Bandeau de présence**, non bloquant (« Tom modifie aussi cette Fiche ») : il s'affiche seulement si l'autre voit aussi ce texte, et ne dit jamais dans quel passage l'autre écrit.
3. **Chaque élément compte à part** : nom, Alias, Type, Illustration, Visibilité et texte. Des modifications concurrentes sur des éléments différents sont toutes gardées, sans avertissement. Le texte forme un seul bloc. Un changement dans un Passage restreint que tu ne vois pas n'est jamais un Conflit pour toi : le serveur réinjecte toujours la dernière version enregistrée de ces passages.
4. **Écran de Conflit** : ton brouillon reste intact dans l'éditeur. À côté s'affichent la version enregistrée par l'autre, filtrée selon ce que tu vois, et ses différences par rapport à la version que tu avais ouverte. Tu choisis « reprendre » (tu intègres ce qu'il a écrit, puis tu réenregistres) ou « garder la mienne » (sa version est remplacée mais reste dans l'historique). Pas d'outil de fusion ligne à ligne.
5. **Les Relations sont des objets à part**, enregistrés tout de suite : jamais de Conflit avec le texte d'une Fiche. Seule la modification simultanée d'une même Relation suit la règle 1. Écrire une Note qui mentionne une Fiche ne touche jamais cette Fiche.
6. **Le texte disparaît pour toi pendant que tu écris** (Fiche ou Note supprimée, fusionnée, ou devenue invisible pour toi) : ton texte reste dans l'éditeur, et un message explique que tu ne peux plus enregistrer ici, sans révéler qui y a accès. Le cas de la Fusion sera précisé dans [Ce que devient une Fiche fusionnée](09-ce-que-devient-une-fiche-fusionnee.md).
7. **Brouillon local** gardé dans le navigateur pendant que tu écris, proposé à la réouverture après un plantage ou une coupure, puis soumis à la même détection de Conflit. Rien n'est publié tant que tu n'as pas enregistré.

Glossaire : ajout de **Conflit**. Le mot « fusion » reste réservé à la Fusion de Fiches.
