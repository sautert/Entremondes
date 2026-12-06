# Garantir la Visibilité côté serveur

Type: grilling
Status: resolved
Blocked by: 03, 05

## Question

Comment le serveur garantit-il qu'aucun contenu invisible pour un lecteur ne lui parvient, par aucun chemin ? À couvrir : passages restreints dans les textes, Relations, Mentions vers des Fiches invisibles, suggestions `@`, recherche globale, Illustrations, historique des modifications, et ce qui se passe quand quelqu'un modifie un texte contenant un passage qu'il ne voit pas (la recherche sur les éditeurs propose de remplacer chaque passage caché par un nœud opaque, porteur d'un simple identifiant, que le serveur remet en place à l'enregistrement : à valider). Contraintes issues d'[Écrire et lire un passage restreint](06-ecrire-et-lire-un-passage-restreint.md) : un passage caché ne laisse **aucune trace** pour qui ne le voit pas (le nœud opaque dans les données envoyées en est-il une ?) ; un passage couvre des paragraphes entiers ; où le remettre si le texte autour a été effacé ? Probablement une ADR.

## Answer

Décidé en discussion le 2026-12-06. Voir [ADR 0004](../../../docs/adr/0004-la-visibilite-appliquee-par-une-seule-porte-sans-trace-dans-les-donnees.md).

1. **Aucune trace, même dans les données.** Un passage caché est retiré du document envoyé au navigateur, sans nœud opaque. « Aucune trace » vaut aussi pour qui ouvre les outils de développement.
2. **Ancrage.** Chaque paragraphe porte un identifiant aléatoire, et le serveur retient après quel paragraphe vient chaque passage. Il remet en place les passages cachés quand quelqu'un enregistre sans les voir. Si le paragraphe d'ancrage a été effacé, le passage va après le paragraphe le plus proche *avant* lui, dans l'ancien ordre, qui existe encore, ou en tête du texte s'il n'en reste aucun. Des passages qui se suivaient gardent leur ordre, et un texte vidé garde ses passages cachés, regroupés en tête.
3. **Une seule porte.** Tout contenu est lu et écrit par un module unique, qui reçoit le Membre et ne rend que ce qu'il voit. Il refuse aussi tout enregistrement qui toucherait à ce que ce Membre ne voit pas (un identifiant de passage caché, une Fiche invisible…). Les routes n'accèdent jamais directement à Drizzle. Une suite de tests de fuite couvre chaque chemin : pages, recherche, suggestions `@`, Relations, Notes qui mentionnent, Illustrations, historique, compteurs, bandeau de présence et écran de Conflit.
4. **Qui change une Visibilité.** Tout Membre qui voit une Fiche, une Note, une Relation ou un passage peut en changer la Visibilité. Les niveaux sont relatifs à l'**Auteur** (celui qui a créé) : « l'Auteur et le MJ », des Membres choisis (dont toujours l'Auteur) et le MJ, ou tout le Monde. Personne ne peut exclure l'Auteur. On peut s'exclure soi-même, après un avertissement (« tu ne le verras plus »).
5. **Un passage n'est jamais plus large que son texte.** Un texte restreint ne propose pas de passage plus large que lui, et les passages ne s'imbriquent pas. Quand un texte se restreint, ses passages plus larges sont resserrés en même temps par intersection, et ce changement entre dans l'historique. Si le texte s'élargit ensuite, ils ne s'élargissent pas tout seuls.
6. **Recherche et Mentions, segment par segment.** L'index de recherche et les Mentions sont tenus par segment : le texte hors passage d'un côté, chaque passage de l'autre, chacun avec sa Visibilité. Un mot ou une Mention présents seulement dans un passage caché ne font remonter ni résultat, ni Note sur la page de la Fiche mentionnée.
7. **Mention vers une Fiche invisible.** Elle s'affiche en texte sans lien, sous le nom figé au moment où elle a été écrite (gardé dans la Mention), jamais sous le nom actuel. Pour une Fiche visible, c'est le nom actuel qui s'affiche.
8. **Accès direct.** Une Fiche, une Note ou une Illustration invisible donne la même page 404 qu'une adresse inexistante. Les adresses utilisent des identifiants aléatoires.
9. **Historique.** Dans une ancienne version, un élément n'est montré que s'il est visible à la fois à l'époque et aujourd'hui (pour un élément supprimé depuis, on prend sa dernière Visibilité connue). Une version sans différence visible pour le lecteur n'apparaît pas dans son historique.
10. **Restaurer une version**, c'est enregistrer de nouveau le contenu de cette version *tel que le lecteur le voit*, Visibilités comprises. Les passages qu'il ne voit pas restent dans leur état actuel. Cela crée une nouvelle version, soumise à la détection de Conflit.
11. **Suppression douce.** On peut supprimer un texte qui contient des passages qu'on ne voit pas, car le bloquer serait une trace. Le texte supprimé, avec ses passages, reste restaurable par le MJ.
12. **Illustrations.** Elles sont servies avec `Cache-Control: private`, à une adresse qui change avec chaque nouvelle Illustration et chaque changement de Visibilité. Une image déjà vue peut rester sur l'appareil de qui l'a vue, ce qui est accepté.

Glossaire : ajout d'**Auteur**, précisions sur **Visibilité** et **Passage restreint**. L'interface affiche le niveau le plus restreint en « moi et le MJ » pour l'Auteur et en « Tom et le MJ » pour les autres ([ADR 0001](../../../docs/adr/0001-rien-n-est-cache-au-mj.md)).
