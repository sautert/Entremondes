# Connexion et invitation des Membres

Type: grilling
Status: resolved
Blocked by:

## Question

Comment un ami se connecte-t-il à Entremondes, et comment devient-il Membre d'un Monde ? Pistes à trancher : connexion via Discord (vous y êtes tous déjà), lien magique par e-mail, mot de passe ; invitation par lien, par pseudo Discord, ou ajout manuel par le MJ.

## Comments

- 2026-12-06 : préférence exprimée en session de cadrage : la connexion via Discord « paraît très bien si elle est possible ». La recherche sur les piles confirme qu'elle l'est (Better Auth), avec une réserve : Discord ne renvoie pas d'e-mail pour les comptes créés par téléphone. Reste à trancher : connexion Discord seule ou avec une alternative, et le mode d'invitation dans un Monde.

## Answer

Résolu le 2026-12-06 (grilling). Termes ajoutés au glossaire : **Nom de Membre**, **Invitation**.

**Connexion**

- Connexion **par Discord uniquement** en première version. Lien magique et mot de passe sont hors périmètre ; on les ajoutera si le besoin s'en fait sentir.
- Il faut une **Invitation** pour ouvrir un compte. Seule exception : la toute première personne qui se connecte (le développeur). Aucun rôle d'administrateur n'est nécessaire.
- Toute personne qui a un compte peut créer un Monde et en devient MJ.
- Le nom d'affichage et l'avatar Discord sont repris à chaque connexion ; on ne les modifie pas dans Entremondes.

**Invitation**

- Une seule Invitation par Monde : un lien réutilisable sans limite d'usage, que seul le MJ voit et partage (dans le salon Discord, par exemple).
- Le MJ peut la remplacer par un nouveau lien ; l'ancien cesse alors de fonctionner.
- Ouvrir l'Invitation puis se connecter fait entrer directement dans le Monde, sans validation par le MJ. Une personne déjà Membre arrive simplement sur le Monde.
- Écartés : l'ajout par pseudo Discord (il faut que la personne se soit déjà connectée) et l'entrée automatique des membres d'un serveur Discord (le Monde dépendrait de Discord, et il faudrait accéder à la liste des serveurs de chacun).

**Nom de Membre**

- En rejoignant ou en créant un Monde, la personne choisit son Nom de Membre, prérempli avec son nom Discord.
- C'est un nom libre, rattaché à aucune Fiche (rattacher un Membre à la Fiche de son personnage viendra peut-être plus tard). Il est unique dans le Monde, sans tenir compte des majuscules, et seul le Membre peut le changer, quand il veut.
- Dans la liste des Membres, on l'affiche avec le nom et l'avatar Discord. Ailleurs (historique, choix des Membres d'une Visibilité), on affiche le Nom de Membre avec l'avatar Discord.

**En local**

- L'application tourne sur le PC du développeur avec une vraie connexion Discord : une application Discord gratuite, avec `http://localhost` comme adresse de retour.
- Une **connexion de test** avec des Membres fictifs permet d'essayer la Visibilité à plusieurs. Elle n'est active qu'en local, jamais en production.
- Héberger la version du groupe sur le PC du développeur relève de l'hébergement : voir « État des lieux du serveur de l'ami » et la partie Exploitation de la carte.
