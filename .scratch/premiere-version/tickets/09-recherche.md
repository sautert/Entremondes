# 09 : Recherche

**What to build:** un champ de recherche toujours présent dans l'en-tête des pages d'un Monde, ouvert aussi par `/` ou Ctrl+K. Il trouve les noms, Alias et textes des Fiches, et les titres et textes des Notes du Monde courant. La recherche ignore majuscules et accents, cherche chaque mot en préfixe et exige tous les mots. Une liste déroulante d'environ 8 résultats apparaît à partir de 2 caractères, après une courte pause. Entrée ouvre une page de résultats complète, avec sa propre adresse. Les Fiches viennent d'abord (par le nom, puis par un Alias, puis par le texte, bm25 dans chaque niveau), puis les Notes. Pour une Fiche : nom, Type et Alias trouvé ou extrait du paragraphe, mot surligné ; pour une Note : titre, date, extrait. Sans résultat : « Rien trouvé pour « … » ».

L'index FTS5 (`unicode61 remove_diacritics 2`) a une ligne par segment, avec la Visibilité du segment et de son conteneur. Un mot présent seulement dans un passage invisible ne fait remonter ni résultat, ni extrait, ni compteur. L'extrait vient du seul segment trouvé. La même correspondance servira aux suggestions `@` (ticket 10).

Source : spec, stories 79 à 89 ; module 4 ; ticket wayfinder 13.

**Blocked by:** 07

**Status:** ready-for-agent

- [x] Champ d'en-tête, `/` et Ctrl+K ; liste déroulante ; page de résultats à son adresse
- [x] Préfixe, sans casse ni accents, tous les mots exigés
- [x] Classement Fiches (nom > Alias > texte) puis Notes ; extrait du seul segment trouvé, mot surligné
- [x] « Rien trouvé pour « … » »
- [x] Monde courant seulement
- [x] Tests de fuite (résultats, extraits, compteurs) : Fiche invisible, Note invisible, mot présent seulement dans un passage invisible
- [x] L'index suit chaque enregistrement

## Comments

- 2026-12-07, implémentation : « tous les mots exigés » s'applique **dans un même nom, Alias, titre ou segment** (une ligne de l'index), pas sur l'élément entier : `Bren forge` ne trouve pas une Fiche nommée Bren dont le texte parle de forge. C'est ce qui garantit qu'un mot visible et un mot caché ne se combinent jamais, et que l'extrait vient d'un seul segment. À rouvrir si le groupe en souffre (combiner les lignes *visibles* d'un même élément resterait sûr).
- bm25 s'appuie sur les statistiques de toute la table (autres Mondes, éléments et passages invisibles compris) : un contenu caché peut infléchir l'**ordre** de résultats visibles, sans jamais en ajouter, ni changer un extrait ou un nombre. Canal très faible, accepté pour l'instant.
- Une Note trouvée par son seul titre montre comme extrait le début de son texte hors passage.
- Le test de fuite pour un **Membre retiré** viendra avec le ticket 17 (le retrait n'existe pas encore dans la porte).
