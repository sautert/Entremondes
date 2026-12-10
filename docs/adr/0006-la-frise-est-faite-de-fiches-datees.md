# La Frise est faite de Fiches datées

La **Frise** n'a pas d'objet à elle. Un fait de la **Frise** est une **Fiche** de Type « Personnage » ou « Événement » à laquelle on a donné une **Datation**. Une **Fiche** sans **Datation** n'y figure pas. La **Datation** fait partie de la **Fiche** : elle en partage la **Visibilité**, ses changements créent une **Version** et peuvent causer un **Conflit**, et elle suit la **Fiche** dans la **Fusion** et la **Corbeille**. Le groupe a fait ce choix parce qu'un fait de l'histoire du **Monde** a besoin de tout ce qu'une **Fiche** a déjà. Il a un texte, des **Mentions** et des **Relations**. On le retrouve par la recherche. Il obéit à la **Visibilité** sans laisser de trace ([ADR 0004](0004-la-visibilite-appliquee-par-une-seule-porte-sans-trace-dans-les-donnees.md)). Un objet à part aurait dû refaire tout cela, pour un développeur seul.

## Considered Options

- **Un objet « fait de la Frise » à part** : écarté. Il aurait fallu lui redonner la **Visibilité**, l'historique, la **Corbeille**, la recherche et les **Mentions**, et relier chaque fait à la **Fiche** qu'il raconte.
- **Tout Type de Fiche est datable** : d'abord retenu, puis écarté le 2026-12-10. Dater un Lieu ou un Objet n'a pas de sens pour le groupe, et le champ encombrait leur formulaire. Seuls les Types de départ « Personnage » et « Événement » sont datables (casse ignorée) ; les Types qu'un **Monde** ajoute (« Bataille », « Traité ») ne le sont pas, ce qui évite d'avoir à régler les Types datables.
- **Placer sur la Frise des faits sans date**, rangés à la main « juste après » un autre fait : écarté. Il aurait fallu un repère par fait, et une règle pour les repères invisibles ou supprimés. Un fait dont on ignore la date reçoit une date approximative (« vers 240 »), ou attend hors de la **Frise**.
- **Une Datation avec sa propre Visibilité**, plus étroite que celle de la **Fiche** (« tous connaissent la Chute, seul le MJ sait quand ») : écarté. C'est cher : historique, **Conflit**, ordre manuel autour de faits invisibles. Le **MJ** garde la date dans un **Passage restreint** et date la **Fiche** quand le groupe la découvre.

## Consequences

- L'ordre manuel de deux faits tombés au même rang n'appartient pas à la **Fiche**. Il est enregistré tout de suite, sans **Version** ni **Conflit**, comme une **Relation**.
