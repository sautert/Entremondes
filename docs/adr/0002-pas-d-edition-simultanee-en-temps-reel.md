# Pas d'édition simultanée en temps réel

Deux **Membres** ne peuvent pas modifier le même texte en voyant les frappes l'un de l'autre, à la façon de Google Docs. Chacun écrit sa propre copie, et Entremondes repère le **Conflit** au moment d'enregistrer : rien n'est écrasé sans que celui qui enregistre l'ait choisi, et chaque enregistrement entre dans l'historique. Un bandeau signale quand quelqu'un d'autre a ouvert le même texte pour le modifier. Le groupe a fait ce choix parce que l'édition en temps réel (Yjs) partage le document entier avec chaque éditeur et ne sait pas cacher une partie de ce document à certains d'entre eux : elle ferait fuiter les **Passages restreints**, que le serveur doit retirer avant d'envoyer un texte. De plus, en séance, chacun prend surtout ses propres notes, et deux personnes modifient rarement la même **Fiche** au même moment.

## Considered Options

- **Édition en temps réel (Tiptap + Yjs)** : écartée. Elle est incompatible avec les **Passages restreints** sans un découpage du document en sous-documents par **Visibilité**, trop coûteux pour la première version.
- **Le dernier enregistrement gagne** : écarté. Une perte silencieuse en pleine partie, que seul l'historique permettrait de rattraper.
- **Un verrou pendant la modification** : écarté. Il bloque les autres, et un verrou oublié (onglet resté ouvert) devrait expirer.

## Consequences

Si l'on veut un jour une Note de séance écrite à plusieurs en direct, il faudra rouvrir cette décision. Il faudra alors traiter les **Passages restreints** autrement, par exemple avec un sous-document par **Visibilité**.

## Précision : « garder la mienne » (ticket 13)

Après un **Conflit**, ce que le **Membre** a modifié se mesure toujours par rapport à la **Version** qu'il a ouverte, et ce que d'autres ont fait, par rapport à la **Version** courante qu'il a vue sur l'écran de **Conflit**. « Garder la mienne » ne remplace donc l'autre version que pour les éléments en **Conflit** : ses autres changements (un nom, une **Visibilité**…) sont gardés. Réenregistrer le brouillon en prenant simplement la **Version** courante pour base les aurait défaits sans le dire. Si quelqu'un enregistre encore entre-temps, c'est un nouveau **Conflit**.
