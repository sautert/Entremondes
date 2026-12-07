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
