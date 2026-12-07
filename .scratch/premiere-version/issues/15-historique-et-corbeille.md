# Historique des modifications et corbeille du MJ

Type: grilling
Status: resolved
Blocked by: 12

## Question

Comment se présente et se garde l'**historique des modifications**, et comment fonctionne la **corbeille du MJ**, dans la mesure retenue par [Découper la première version](12-decouper-la-premiere-version.md) : lister, consulter et restaurer une version ; lister et restaurer ce qui est supprimé. Sont repoussés : la comparaison entre deux versions, le vidage de la corbeille pour de bon, la Fusion (donc les Fiches absorbées). Déjà décidé : chaque enregistrement crée une version ; qui voit quelle version et ce que fait une restauration (voir [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md)) ; « garder la mienne » en cas de Conflit s'y appuie ([Modifications simultanées d'une même Fiche](08-modifications-simultanees.md)). À trancher :

- **Durée de conservation** : tout, toujours, ou regroupement des petites versions successives d'un même Membre ?
- **Écran de l'historique** : liste des versions (qui, quand), consultation d'une version, restauration ; pour les Fiches, les Notes et les Relations ; où on y accède.
- **Corbeille du MJ** : textes supprimés en douceur (avec leurs passages), Fiches supprimées comme doublons, Relations ; ce que le MJ y voit et restaure, et ce que deviennent les Relations et les Mentions d'une Fiche qui revient.
- **Ce qu'un Membre voit d'une suppression** : rien, ou une trace dans l'historique quand il voyait l'élément supprimé.

## Answer

Résolu le 2026-12-07 (grilling). Pas d'ADR : ces choix se défont facilement.

1. **Conservation** : toutes les Versions, pour toujours, sans regroupement ; chaque enregistrement (explicite) en crée une.
2. **Contenu d'une Version** : Fiche = nom, Alias, Type, Illustration, Visibilité, texte et Passages restreints ; Note = titre, Visibilité, texte et passages ; Relation = libellé, libellé inverse, Visibilité. Les anciennes Illustrations restent sur le disque pour pouvoir être restaurées. Les extrémités d'une Relation sont fixes : pour relier une autre Fiche, on supprime et on recrée.
3. **Écran de l'historique** : bouton « Historique » sur la page d'une Fiche ou d'une Note ; historique d'une Relation depuis son menu sur la page de la Fiche (petite liste, pas de page à part). Liste de la plus récente à la plus ancienne : Nom de Membre, date, éléments changés (calculés comme pour le Conflit, filtrés selon le lecteur). Un clic ouvre la Version en lecture seule, telle que le lecteur la voit, avec « Restaurer cette version ». On restaure la Version entière, jamais élément par élément (règles de [Garantir la Visibilité côté serveur](07-garantir-la-visibilite-cote-serveur.md)). Sur téléphone : consultation seulement, restauration sur ordinateur.
4. **Supprimer** : tout Membre qui voit un élément peut le supprimer, après confirmation ; un message « Supprimé · Annuler » laisse quelques secondes pour se rattraper. Ensuite seul le MJ restaure. Pour les autres Membres, aucune trace : absent des listes et de la recherche, page 404, Mentions en texte sans lien. Pas de corbeille personnelle.
5. **Corbeille du MJ** : page réservée au MJ listant Fiches, Notes et Relations supprimées (sorte, Type, qui a supprimé, quand), filtrable par sorte ; consultation en lecture seule avant restauration. Un élément restauré revient intact (même adresse, même Visibilité, historique complet) ; la suppression et la restauration figurent dans son historique (« supprimé par Tom », « restauré par le MJ »).
6. **Une Fiche qui part et revient** : ses Relations disparaissent avec elle sans entrer à part dans la Corbeille, et reviennent avec elle (sauf celles supprimées pour elles-mêmes avant). Les Mentions gardant l'identifiant de la Fiche, elles redeviennent des liens d'elles-mêmes. Une Relation supprimée pour elle-même dont l'autre extrémité est dans la Corbeille ne se restaure qu'après cette Fiche ; la Corbeille le signale.

Glossaire : ajout de **Version** et **Corbeille**.

À reprendre dans [Retirer un Membre d'un Monde](16-depart-d-un-membre.md) : restaurer une Version dont la Visibilité « Membres choisis » cite un Membre retiré depuis.
