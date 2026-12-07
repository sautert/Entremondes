# Ce que devient une Fiche fusionnée

Type: grilling
Status: resolved
Blocked by: 07

## Question

Quand le MJ fusionne deux Fiches, que deviennent leurs textes, Alias, Illustrations, Relations, les Mentions qui pointaient vers celle qui disparaît, et leurs Visibilités quand elles diffèrent ?

## Comments

- 2026-12-06 — Note de [Modifications simultanées d'une même Fiche](08-modifications-simultanees.md) : un Membre peut être en train de modifier la Fiche qui disparaît. Son texte reste dans l'éditeur et un message l'avertit. Reste à décider ici ce qu'on lui propose (par exemple, aller vers la Fiche gardée).
- 2026-12-06 — Note de [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md) : les Mentions vers une Fiche invisible gardent le nom figé au moment où elles ont été écrites, et les Visibilités sont relatives à l'Auteur. Il faut donc aussi décider ici quel Auteur porte la Fiche gardée, et comment fusionner deux Visibilités sans élargir ce que l'une cachait (une intersection, comme pour un texte qui se restreint ?).

## Answer

Décidé en discussion le 2026-12-07. Voir [ADR 0005](../../../docs/adr/0005-une-fusion-n-elargit-jamais-la-visibilite.md). Notations : G désigne les Membres qui voient la Fiche gardée, A ceux qui voyaient la Fiche absorbée. Le MJ fait partie des deux.

1. **Fiche gardée.** Le MJ choisit la Fiche gardée. Elle garde son adresse, son nom, son Type, son Auteur et sa Visibilité. Il pourra ensuite la renommer ou changer son Type comme d'habitude.
2. **Aucun élargissement.** La Fusion ne rend jamais rien visible à qui ne le voyait pas. Elle est refusée si une intersection excluait un Auteur de ce qu'il a créé, qu'il s'agisse d'un texte, d'un passage ou d'une Relation. Le message liste chaque blocage (« Le texte de *Le Forgeron* est d'Alice, qui ne voit pas *Bren* »). Le MJ change alors une Visibilité, ou choisit l'autre Fiche comme Fiche gardée, puis recommence.
3. **Texte.** Le texte de la Fiche absorbée est ajouté à la fin du texte de la Fiche gardée, sous un titre « Fusionné depuis *Le Forgeron* », sans réécriture automatique. Si G n'est pas inclus dans A, l'ensemble devient un Passage restreint de Visibilité A ∩ G, dont l'Auteur est celui de la Fiche absorbée. Les passages ne s'imbriquent pas : les passages qu'il contenait déjà prennent chacun l'intersection de leur Visibilité et de celle du texte qui les accueille.
4. **Alias.** Le nom et les Alias de la Fiche absorbée deviennent des Alias de la Fiche gardée seulement si G ⊆ A. Sinon, le nom n'apparaît que dans le titre du passage. Le MJ peut ajouter l'Alias à la main.
5. **Illustration.** Si la Fiche gardée a une Illustration, elle la garde. Sinon, elle prend celle de la Fiche absorbée, mais seulement si G ⊆ A. Une Illustration non reprise est supprimée en douceur avec la Fiche absorbée.
6. **Relations.** Elles visent désormais la Fiche gardée, et leur Visibilité est réduite par intersection avec A. Une Relation entre les deux Fiches fusionnées est supprimée. Les Relations devenues identiques (même autre extrémité, mêmes libellés, même Visibilité après l'intersection) sont réunies en une seule.
7. **Mentions.** Une Mention vers la Fiche absorbée continue de la viser. La porte unique la résout vers la Fiche gardée, en suivant la chaîne des Fusions, mais seulement pour les lecteurs de A ∩ G. Ceux-là voient le nom actuel avec un lien, et la Note figure sur la page de la Fiche gardée. Pour les autres, rien ne change : nom figé, pas de lien, et la Note n'apparaît pas parmi celles qui mentionnent la Fiche gardée.
8. **Ancienne adresse.** Elle redirige vers la Fiche gardée si le lecteur voit celle-ci. Sinon, elle donne la page 404 habituelle. La redirection suit la chaîne des Fusions.
9. **Membre en train de modifier la Fiche absorbée.** Son texte reste dans l'éditeur. S'il voit Bren, le message « Cette Fiche a été fusionnée dans *Bren* » porte un lien vers elle. Sinon, il reçoit le message générique. Rien n'est enregistré automatiquement. Celui qui modifie la Fiche gardée au même moment tombe sur la détection de Conflit habituelle.
10. **Historique, pas de « défaire ».** Avant de confirmer, le MJ voit un aperçu des deux Fiches côte à côte. La Fusion crée une version « Fusion avec *Le Forgeron* » de la Fiche gardée, restaurable comme toute version. Cette version n'apparaît pas pour qui n'y voit aucune différence (règle existante). La Fiche absorbée est supprimée en douceur et reste consultable par le MJ.

Glossaire : précision sur **Fusion**, ajout de **Fiche gardée** et **Fiche absorbée**.
