# Réglages du MJ : libellés d'ère et Date en cours

Status: resolved
Blocked by: 02

Voir `../spec.md` (sections Affichage d'une date, La page Frise, Réglages du MJ).

- Une migration ajoute au Monde deux libellés d'ère facultatifs (années ≥ 0, années < 0) et une Date en cours facultative (année, mois et jour facultatifs, sans « vers »).
- Un panneau de réglage sur la page Frise, montré au MJ seul et sur ordinateur seulement. Le serveur refuse ces réglages à tout autre Membre. La Date en cours peut s'effacer. Mêmes vérifications de date que la Datation.
- Les libellés d'ère s'appliquent à tout affichage de date : Frise, page de Fiche, historique, aperçu du formulaire. « 120 av. C. » pour une année négative. Sans libellé : « -120 ». Fonction pure testée unitairement.
- La Date en cours apparaît sur la Frise à son rang (après les faits de même rang) : « Aujourd'hui · 12 mai 612 ». Elle respecte le filtre de période.

## Comments

La ligne « Aujourd'hui » respecte le filtre de période : raccordement fait avec le ticket 03.
