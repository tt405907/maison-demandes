# Feuille de route

L'objectif : il peut demander quelque chose en touchant une image, et toute la famille le sait, même quand elle est à l'étage ou au travail.
Les besoins non urgents s'accumulent dans une liste visible par tous, au lieu d'arriver d'un coup.

Règle de base : **les applis marchent avec un simple lien, sans compte et sans Claude**.
Claude ne peut intervenir que côté serveur, et seulement si on le veut (phase 5).

---

## Phase 1 : première version ✅ (faite le 21/12/2026)

- [x] **Son écran** (iPad grand format + téléphone) : de grosses images, pas de texte à taper, pas de geste compliqué.
  - Besoins immédiats : thé, café, boire, manger, goûter, bonbonne vide (urgent), viens me voir, toilettes, froid, chaud, coucher, j'ai mal (urgent).
  - 🛒 Courses en images, rangées par rubriques. Toucher ajoute ✓, toucher à nouveau retire.
  - ⭐ « Pour plus tard » : vêtements, chaussons, chargeur, coiffeur, promenade… Ce sont les envies qu'il veut garder sans déranger tout de suite.
  - Une grande confirmation « ✅ Sent! » avec un bouton **Cancel** en cas d'erreur.
  - Il voit si quelqu'un a répondu : « ✅ Marie is coming ».
  - Une voix lit ce qu'il touche, en anglais ou en français. Elle se coupe d'un bouton.
  - Protection contre les doubles appuis, et pas de nouvel envoi si la même demande date de moins de 10 minutes.
- [x] **Écran famille** : demandes en cours (« J'arrive » / « Fait »), courses (« Acheté »), pour plus tard, historique.
- [x] **Anglais / français par appareil** : son écran démarre en anglais, celui de la famille en français.
- [x] **Notifications iPhone** avec ntfy :
  - prioritaire pour l'urgent ;
  - « Marie s'en occupe » envoyé aux autres, pour ne pas venir à trois ;
  - relance automatique au bout de 10 minutes sans réponse ;
  - résumé des courses chaque soir à 17 h.
- [x] **Mini base de données** dans un Google Sheet : catalogue modifiable depuis le téléphone, historique, archive automatique.
- [x] **Fonctionne sans réseau** : l'appli s'ouvre quand même, et les demandes partent dès que la connexion revient.

## Phase 2 : mise en route (toi, environ 30 min), à faire maintenant

- [ ] Créer le Google Sheet et le serveur (README, étape 1).
- [ ] Publier sur GitHub Pages (étape 2).
- [ ] Installer ntfy sur tous les iPhones et faire le test de notification (étape 4).
- [ ] Mettre l'icône sur son iPad et son téléphone, et activer l'**Accès guidé** (étape 5).
- [ ] Indiquer son prénom dans l'onglet Reglages.

## Phase 3 : essai avec lui (1 à 2 semaines)

Observer sans corriger tout de suite, puis ajuster dans le Sheet, sans toucher au code :
- [ ] Quelles tuiles utilise-t-il vraiment ? On enlève celles qui ne servent pas (`actif` = FALSE), car moins de choix, c'est plus facile.
- [ ] Les mots anglais sont-ils les bons pour lui ? Par exemple « Crisps » ou « Chips », « Sweets » ou « Candy ».
- [ ] Les images sont-elles assez grandes ? Assez nombreuses par écran ?
- [ ] Les relances toutes les 10 minutes : trop, ou pas assez ?
- [ ] Les notifications arrivent-elles bien chez tout le monde, y compris en mode Concentration ?

## Phase 4 : améliorations prévues

Par ordre d'intérêt pour lui :

1. **De vraies photos à la place des emojis** : la photo de *votre* bonbonne, de *son* thé, de *ses* chips préférées.
   C'est beaucoup plus facile à reconnaître après un AVC. On prend la photo depuis l'écran famille, et elle est rangée dans Google Drive.
2. **Messages de la famille vers lui**, en images avec la voix : « J'arrive dans 10 min », « Je rentre à 18 h », « Je suis au magasin ».
   Ça le rassure quand personne ne répond tout de suite.
3. **Pictogrammes ARASAAC** : une banque gratuite d'images faites pour les personnes qui ont du mal à parler (aphasie), utilisée par les orthophonistes.
   À proposer en plus des emojis et des photos.
4. **Ajouter une envie avec l'appareil photo de l'iPad** : il photographie l'objet (une paire de chaussons, un produit vu à la télé…), et la photo arrive dans « Pour plus tard ».
5. **Rappels à heure fixe sur son écran** : médicaments, rendez-vous, kiné, avec une grosse image et la voix.
6. **« Qui est à la maison ? »** : chacun indique s'il est là, au travail ou en courses. Son écran montre les visages des personnes présentes, et l'alerte peut viser d'abord celles qui sont à la maison.
7. **Stock de bonbonnes** : on indique combien il en reste. Quand il signale la dernière vide, la bonbonne s'ajoute automatiquement aux courses.
8. **Ajouter aux courses depuis l'écran famille**, avec le même catalogue en images.
9. **Pages et thèmes** : plusieurs pages de besoins si le catalogue grandit, mode sombre le soir, tailles de tuiles réglables.

## Phase 5 : optionnelle, Claude côté serveur uniquement

Rien d'indispensable. Les applis restent sans Claude, et seul le Google Sheet serait lu :
- un **bilan hebdomadaire** envoyé à la famille, par une tâche planifiée de Claude qui lit le Sheet : ce qu'il a demandé le plus, aux heures où il a besoin d'aide, les envies en attente depuis longtemps ;
- transformer la liste de courses en **panier de drive** (Leclerc, Carrefour…) ;
- proposer de nouvelles tuiles d'après ce que la famille note à la main.

## Limites à connaître

- Ce **n'est pas** un bouton d'alerte médicale. Sans réseau ou sans batterie, rien ne part. Pour les vraies urgences : le 15 ou le 112, ou une téléassistance.
- ntfy.sh est un service public gratuit : le nom du canal fait office de mot de passe.
  Si besoin, on pourra passer à Firebase, qui demande plus de réglages mais offre un accès privé.
- Le serveur Google gratuit suffit très largement pour une famille, avec des milliers de demandes par jour possibles.
