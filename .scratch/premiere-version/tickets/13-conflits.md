# 13 : Conflits

**What to build:** deux Membres qui modifient la même Fiche, Note ou Relation ne s'écrasent jamais en silence. Chaque enregistrement porte la Version de départ. Si, depuis, quelqu'un a modifié un élément (nom, Alias, Type, Illustration, Visibilité, texte comme un seul élément ; titre pour une Note ; libellés pour une Relation) que le lecteur voit et qu'il a lui aussi modifié, l'enregistrement est refusé sans rien écraser. Des modifications concurrentes sur des éléments différents sont toutes gardées sans avertissement. Un changement dans un Passage restreint que le lecteur ne voit pas n'est jamais un Conflit pour lui.

L'écran de Conflit garde le brouillon intact à gauche et montre à droite la version de l'autre, filtrée pour le lecteur, avec ses différences par rapport à la version ouverte. « Reprendre » laisse intégrer puis réenregistrer ; « garder la mienne » réenregistre avec la Version courante comme base (la version de l'autre reste dans l'historique). Si le texte disparaît pendant qu'on écrit (supprimé ou devenu invisible), on garde son texte dans l'éditeur avec un message qui explique qu'on ne peut plus enregistrer ici, sans révéler qui y a accès.

Source : spec, stories 99 à 103, 105, 106 ; module 2 (comparaison élément par élément) ; ADR 0002 ; ticket wayfinder 08.

**Blocked by:** 07, 11

**Status:** done

- [x] Conflit détecté élément par élément pour une Fiche, une Note et une Relation
- [x] Éléments différents modifiés en même temps : tout est gardé
- [x] Un changement dans un passage invisible n'est jamais un Conflit
- [x] Test de fuite de l'écran de Conflit (la version de l'autre est filtrée)
- [x] « Reprendre » et « garder la mienne »
- [x] Texte disparu pendant l'écriture : message sans révélation, texte gardé
- [x] Parcours Playwright à deux onglets

## Comments

- Fait. Chaque enregistrement envoie `baseRevisionId` (la Version ouverte) ; après un Conflit, aussi `overRevisionId` (la Version courante vue). Ce que le Membre a modifié se mesure toujours par rapport à la Version ouverte : « garder la mienne » remplace donc l'autre version pour les seuls éléments en Conflit et garde ses autres changements (sinon, réenregistrer le brouillon tel quel aurait défait, par exemple, un nom changé par l'autre). « Reprendre » enlève le choix, laisse intégrer puis enregistrer avec la même base. Un nouvel enregistrement entre-temps donne un nouveau Conflit.
- L'Illustration compte comme un élément à part, mais elle se change sur sa propre page, enregistrée tout de suite, comme une Relation : le formulaire de la Fiche ne la touche jamais, donc jamais de Conflit avec lui. Deux Illustrations envoyées en même temps : la dernière gagne, les deux restent dans les Versions.
- Les différences du texte se lisent bloc par bloc (ajouté, retiré, modifié), par identifiant de paragraphe, sans fusion ligne à ligne.
- Les formulaires de Fiche, de Note et de Relation passent par `use:enhance` (`keepDraft`) : un texte disparu garde la page et le brouillon. Sans JavaScript, il donne encore une 404.
- Le brouillon local (ticket 14) n'est pas fait ici.
- Parcours Playwright sous Alpine : `PLAYWRIGHT_CHROMIUM=/usr/bin/chromium`.
- Revue : une Version de départ qui n'est pas une Version de l'élément que le Membre voyait est refusée (`unknown-revision`, « rouvre la page »). Les différences montrées ne citent plus un passage que le lecteur ne voit plus. Une Mention d'une Fiche devenue visible depuis l'ouverture garde son lien et ne compte plus comme une modification. Le choix de « garder la mienne » est consigné dans l'ADR 0002.
- Laissé en l'état : après « garder la mienne », un passage que l'autre a resserré hors de la vue du Membre revient, copié, avec son ancienne Visibilité, s'il était dans le brouillon. Le prendre pour le passage caché trahirait son existence, ce qu'a écarté la revue du ticket 07. Le Membre retiré (ticket 17) ne fait encore l'objet d'aucun test de fuite.
