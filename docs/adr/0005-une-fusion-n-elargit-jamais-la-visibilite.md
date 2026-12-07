# Une Fusion n'élargit jamais la Visibilité

Une **Fusion** ne rend jamais visible à un **Membre** ce qu'il ne voyait pas avant. La **Fiche gardée** conserve sa **Visibilité**. Le contenu qu'apporte la **Fiche absorbée** reste limité à ceux qui la voyaient. Son texte devient au besoin un **Passage restreint**. Ses **Relations** voient leur **Visibilité** réduite par intersection. Ses **Alias** et son **Illustration** ne passent que si tous ceux qui voient la **Fiche gardée** voyaient déjà la **Fiche absorbée**. Ses **Mentions** ne mènent à la **Fiche gardée** que pour ceux qui voyaient les deux. Quand cette règle exclurait un **Auteur** de ce qu'il a créé, la **Fusion** est refusée, et le **MJ** doit d'abord aligner les **Visibilités** lui-même. Le groupe a fait ce choix parce que le cas typique d'une **Fusion** est un doublon né de la **Visibilité** elle-même : deux joueurs ont chacun créé en privé une **Fiche** sur le même personnage. Une **Fusion** qui révélerait les notes de l'un à l'autre, ou seulement que « Le Forgeron » est « Bren », trahirait ce que chacun avait choisi de cacher. Élargir doit rester un geste délibéré, séparé de la **Fusion**.

## Considered Options

- **Le MJ tranche à chaque Fusion** : l'écran liste ce qui deviendrait visible et pour qui, puis le **MJ** confirme. Écarté, parce qu'un élargissement noyé dans une confirmation passe trop facilement.
- **Mentions redirigées pour tous** : écarté. Un lecteur qui ne voyait pas la **Fiche absorbée** apprendrait l'équivalence des deux noms, et la Note apparaîtrait sur la page de la **Fiche gardée**.

## Consequences

- Une **Mention** vers une **Fiche absorbée** continue de la viser. La porte unique ([ADR 0004](0004-la-visibilite-appliquee-par-une-seule-porte-sans-trace-dans-les-donnees.md)) la résout vers la **Fiche gardée** au moment de la lecture. Elle le fait en suivant toute la chaîne de **Fusions**, et seulement pour les lecteurs qui voyaient les deux **Fiches**. L'ancienne adresse suit la même règle.
- Il n'y a pas de « défaire » en première version. La **Fusion** est une version de l'historique de la **Fiche gardée**, et la **Fiche absorbée** est supprimée en douceur.
