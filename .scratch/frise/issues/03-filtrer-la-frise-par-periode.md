# Filtrer la Frise par période

Status: ready-for-agent
Blocked by: 02

Voir `../spec.md` (section La page Frise).

- Filtre « de l'an X à l'an Y » sur la page Frise, à l'adresse `?de=<année>&a=<année>`. Chaque borne est facultative. Une valeur non entière est ignorée, comme si le paramètre était absent.
- Un fait figure dans le filtre si sa Datation recoupe l'intervalle :
  - pour un instant, son année est dans l'intervalle ;
  - pour une période, elle chevauche l'intervalle ;
  - pour une période en cours, son début est ≤ Y.

  Le « vers » ne compte pas. La règle de recoupement est une fonction pure, testée unitairement.
- Les sauts de siècle ne listent que les siècles du résultat filtré. Message dédié quand rien ne correspond.
- Le filtre marche aussi sur téléphone.
