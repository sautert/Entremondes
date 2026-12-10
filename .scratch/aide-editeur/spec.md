# Spec : aide de l'éditeur

Status: resolved

Source : les décisions du 2026-12-09 et le [glossaire](../../GLOSSARY.md) (**Mention**, **Passage restreint**, **Visibilité**).

## Problem Statement

Dans l'éditeur de texte sur ordinateur, on mentionne une Fiche en tapant `@`, et on ouvre un Passage restreint en tapant `/` en début de ligne. Rien ne l'indique à l'écran : un Membre qui ne connaît pas ces commandes ne peut pas savoir qu'elles existent. Il ne sait pas non plus comment sortir d'un passage (Entrée sur une ligne vide). Seul le raccourci Ctrl+Maj+H est affiché, dans la bulle « Restreindre », et seulement une fois des paragraphes sélectionnés.

## Solution

La barre d'outils de l'éditeur gagne deux boutons, « @ Mentionner » et « 🔒 Passage restreint » (qui affiche `/`, son geste au clavier). Chacun fait exactement ce que fait le geste au clavier, si bien qu'en s'en servant on apprend ce geste. Tant que le curseur est dans un Passage restreint, une mention grisée en bas du passage dit comment en sortir. L'aide est la même pour tous et toujours visible.

## User Stories

1. En tant que Membre qui découvre l'éditeur, je veux voir un bouton « @ Mentionner » dans la barre d'outils, pour savoir qu'on peut mentionner une Fiche.
2. En tant que Membre, je veux que « @ Mentionner » insère `@` au curseur, pour que les suggestions de Fiches habituelles s'ouvrent dès que je tape quelques lettres, comme après un `@` tapé au clavier.
3. En tant que Membre, je veux qu'après le `@` inséré par le bouton, quelques lettres filtrent les Fiches comme au clavier, pour n'avoir qu'une seule façon de choisir.
4. En tant que Membre dont le curseur est collé à un mot, je veux qu'une espace soit ajoutée avant le `@`, pour que la Mention ne se colle pas au mot.
5. En tant que Membre qui clique sur « @ Mentionner » alors que l'éditeur n'a pas le focus, je veux que le `@` s'insère à la fin du texte, pour que le bouton fasse toujours quelque chose de prévisible.
6. En tant que Membre qui a utilisé le bouton, je veux voir le `@` qu'il a tapé dans mon texte, pour pouvoir ensuite le taper moi-même.
7. En tant que Membre, je veux voir un bouton « 🔒 Passage restreint » avec `/` affiché dessus, pour savoir qu'un passage s'ouvre aussi en tapant `/`.
8. En tant que Membre qui a sélectionné des paragraphes, je veux que « 🔒 Passage restreint » ouvre le choix « Qui peut voir ce passage ? » pour ces paragraphes, comme la bulle « Restreindre », pour les restreindre sans connaître le raccourci.
9. En tant que Membre sans sélection, sur une ligne vide, je veux que le bouton ouvre le choix de Visibilité pour un passage nouveau sur cette ligne, pour commencer à y écrire.
10. En tant que Membre sans sélection, sur une ligne remplie, je veux que le passage nouveau s'ouvre sur une ligne vide insérée juste en dessous, pour que ma ligne reste intacte.
11. En tant que Membre, je veux que le passage créé par le bouton soit identique à celui créé par `/`, pour ne pas avoir deux sortes de passages.
12. En tant que Membre dont le curseur est dans un Passage restreint, je veux que le bouton soit désactivé, puisque les passages ne s'imbriquent pas.
13. En tant que Membre, je veux trouver Ctrl+Maj+H (⌘⇧H sur Mac) dans l'infobulle du bouton, pour apprendre le raccourci de restriction d'une sélection sans que le bouton soit surchargé.
14. En tant que Membre utilisant une technologie d'assistance, je veux que le bouton annonce son raccourci (`aria-keyshortcuts`), pour le connaître aussi.
15. En tant que Membre qui écrit, le curseur dans un Passage restreint, je veux voir en bas de ce passage « Entrée sur une ligne vide pour sortir du passage », pour savoir comment en sortir.
16. En tant que Membre, je veux que cette mention n'apparaisse que dans le passage où est le curseur, pour ne pas encombrer les autres.
17. En tant que Membre, je veux que la mention disparaisse quand je sors du passage, pour qu'elle ne reste pas à l'écran sans raison.
18. En tant que lecteur d'une Fiche ou d'une Note, je ne veux jamais voir cette mention, puisqu'elle ne concerne que l'écriture.
19. En tant que Membre habitué, je veux que `@`, `/`, Ctrl+Maj+H, la bulle « Restreindre » et le choix de Visibilité marchent comme avant, pour ne rien réapprendre.
20. En tant que Membre, je veux la même aide quels que soient mon rôle et mon ancienneté, sans rien à régler, pour que l'éditeur reste simple.
21. En tant que Membre sur téléphone, je veux que le mode « Corriger » reste tel quel, puisqu'il explique déjà `@Nom` et a son bouton « 🔒 Restreindre… ».

## Implementation Decisions

- **Ce qu'on fait connaître** : la Mention par `@`, le Passage restreint par `/` en début de ligne, la restriction d'une sélection par Ctrl+Maj+H (⌘⇧H sur Mac), la sortie d'un passage par Entrée sur une ligne vide. Les raccourcis Markdown (`## `, `- `, `**…**`) ne sont pas signalés : les boutons Gras, Italique, Titre et Liste les couvrent déjà.
- **Un seul chemin par geste** : chaque bouton passe par le chemin du clavier.
  - « @ Mentionner » insère le caractère `@` dans le document ; c'est l'extension de Mention existante qui ouvre les suggestions. Pas de second chemin d'insertion de Mention.
  - « 🔒 Passage restreint » avec une sélection restreignable (`restrictableRange`) appelle la même action que la bulle et que Ctrl+Maj+H. Sans sélection, il ouvre le choix de Visibilité comme `/`, et le passage se crée par `openPassageAt`.
- **Où placer un passage nouveau** : une fonction pure ajoutée au module d'édition des passages, à côté de `restrictableRange` et `slashCommand`. À partir de l'état de l'éditeur, elle dit si un passage peut s'ouvrir (non quand le curseur est déjà dans un passage) et où : la ligne du curseur si elle est vide, sinon une ligne vide à insérer juste en dessous. Le bouton s'en sert pour son état désactivé et pour placer le passage.
- **Espace avant `@`** : la règle « ajouter une espace si le caractère avant le curseur n'est pas un blanc ni le début du bloc » est une autre petite fonction pure du même module.
- **Focus** : sans focus, le bouton « @ Mentionner » place le curseur à la fin du texte avant d'insérer. Les boutons gardent la sélection de l'éditeur au clic (comme la bulle, qui empêche le `mousedown` de la lui voler).
- **Affichage** : le bouton « 🔒 Passage restreint » affiche `<kbd>/</kbd>` comme la bulle affiche le sien ; Ctrl+Maj+H figure dans `title` et `aria-keyshortcuts`, avec le libellé Mac ou non déjà calculé pour la bulle.
- **Mention de sortie** : rendue par l'éditeur seulement (décoration ou élément de la vue du nœud Passage), pour le seul passage qui contient le curseur. Elle ne fait pas partie du document enregistré, donc n'apparaît jamais à la lecture.
- **Pour qui** : aucune préférence par Membre, rien à masquer, aucun changement de schéma ni du serveur.
- **Hors éditeur d'ordinateur** : le mode « Corriger » sur téléphone n'est pas touché.

## Testing Decisions

- Un bon test passe par ce que voit et fait le Membre (boutons, texte à l'écran, contenu enregistré), jamais par l'état interne du composant.
- **Seam principal : un parcours Playwright** en fenêtre d'ordinateur, sur le modèle de `e2e/passages-restreints.e2e.ts` et `e2e/mentions.e2e.ts`. Il couvre :
  - « @ Mentionner » insère `@`, quelques lettres proposent une Fiche, le choix insère la Mention ;
  - « 🔒 Passage restreint » sans sélection, sur une ligne remplie : un passage s'ouvre sur la ligne en dessous avec la Visibilité choisie, et la ligne remplie est intacte ;
  - « 🔒 Passage restreint » avec des paragraphes sélectionnés : ils sont restreints comme par la bulle ;
  - le bouton est désactivé quand le curseur est dans un passage, la mention « Entrée sur une ligne vide… » y est visible, puis disparaît quand on en sort ; elle est absente de la page de lecture.
- **Seam secondaire : des tests unitaires Vitest** des fonctions pures ajoutées au module d'édition des passages (où ouvrir un passage nouveau, espace avant `@`), construits sur un état d'éditeur. Il n'en existe pas encore pour ce module ; l'exemple à suivre est `correction.spec.ts`, dans le même dossier.

## Out of Scope

- Signaler les raccourcis Markdown de StarterKit.
- Masquer l'aide, ou l'adapter à chaque Membre (rien n'est retenu par Membre).
- Changer le comportement de `@`, `/`, Ctrl+Maj+H, de la bulle « Restreindre » ou du choix de Visibilité.
- Le mode « Corriger » sur téléphone.
- Des passages imbriqués.

## Further Notes

- Dans le code, on garde les noms anglais du glossaire (_Mention_, _Restricted passage_) ; les libellés à l'écran sont en français, comme ci-dessus.
