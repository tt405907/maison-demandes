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
- [x] **Notifications iPhone** (ntfy au départ, Firebase depuis le 24/12) :
  - prioritaire pour l'urgent ;
  - « Marie s'en occupe » envoyé aux autres, pour ne pas venir à trois ;
  - relance automatique au bout de 10 minutes sans réponse ;
  - résumé des courses chaque soir à 17 h.
- [x] **Mini base de données** dans un Google Sheet : catalogue modifiable depuis le téléphone, historique, archive automatique.
- [x] **Fonctionne sans réseau** : l'appli s'ouvre quand même, et les demandes partent dès que la connexion revient.

## Phase 2 : mise en route (toi, environ 30 min), à faire maintenant

- [ ] Créer le Google Sheet et le serveur (README, étape 1).
- [ ] Publier sur GitHub Pages (étape 2).
- [ ] Activer les notifications dans l'appli famille sur tous les iPhones (étape 4).
- [ ] Mettre l'icône sur son iPad et son téléphone, et activer l'**Accès guidé** (étape 5).
- [ ] Indiquer son prénom dans l'onglet Reglages.

## Phase 3 : essai avec lui (1 à 2 semaines)

Observer sans corriger tout de suite, puis ajuster depuis l'écran famille (⚙️ Plus), sans toucher au code :
- [ ] Quelles tuiles utilise-t-il vraiment ? On cache celles qui ne servent pas (case « Visible »), car moins de choix, c'est plus facile.
- [ ] Remplacer les emojis par des photos de vos vrais produits, ou par des pictogrammes, s'il les reconnaît mieux.
- [ ] Créer ses rappels (médicaments) et vérifier la réserve de bonbonnes.
- [ ] Les mots anglais sont-ils les bons pour lui ? Par exemple « Crisps » ou « Chips », « Sweets » ou « Candy ».
- [ ] Les images sont-elles assez grandes ? Assez nombreuses par écran ?
- [ ] Les relances toutes les 10 minutes : trop, ou pas assez ?
- [ ] Les notifications arrivent-elles bien chez tout le monde, y compris en mode Concentration ?

## Phase 4 : améliorations ✅ (faites le 21/12/2026, testées en mode essai)

- [x] **Vraies photos à la place des emojis** : la photo de *votre* bonbonne, de *son* thé, de *ses* chips préférées.
  C'est beaucoup plus facile à reconnaître après un AVC. On la prend depuis l'écran famille (⚙️ Plus → toucher l'image → 📷).
  Elle est réduite et rangée dans le Sheet : pas besoin de Google Drive.
- [x] **Pictogrammes ARASAAC** : une banque gratuite d'images pour l'aphasie, utilisée par les orthophonistes. On cherche un mot (« thé ») et on choisit.
- [x] **Messages de la famille vers lui** : « J'arrive dans 10 min », « Je suis au magasin », « Bonne nuit »…
  - Ils s'affichent en grand et sont lus à voix haute.
  - L'expéditeur reçoit « 👍 Il a vu ton message ».
  - Les modèles de messages sont modifiables comme les autres images.
- [x] **Une envie avec l'appareil photo de l'iPad** : la tuile 📷 dans « For later ». La photo arrive chez la famille.
- [x] **Rappels à heure fixe** : médicaments, rendez-vous…
  - Une grosse image et la voix, avec un bouton « Done ».
  - Sans réponse au bout de 20 min, la famille est prévenue.
- [x] **« Qui est où ? »** : chacun indique « À la maison », « Au travail »… Son écran montre les prénoms.
- [x] **Réserve de bonbonnes** : « bonbonne vide » enlève une bonbonne de la réserve. Quand la réserve est basse, la bonbonne s'ajoute seule aux courses.
- [x] **Ajouter aux courses depuis l'écran famille**, avec le catalogue en images.
- [x] **Taille des tuiles réglable** sur son écran (🔠), écran famille en onglets.

## Phase 4 bis : idées pour la suite (selon l'essai)

- [ ] **Visages de la famille** : une photo par personne, pour « qui est là » et pour les messages.
- [ ] **Alerte ciblée** : prévenir d'abord ceux qui sont « À la maison ». Possible avec Firebase : chaque iPhone inscrit porte un prénom.
- [ ] **Plusieurs pages de besoins**, si le catalogue grandit.
- [ ] **Notifications sur son iPad** (mis de côté le 24/12) : messages de la famille et rappels, par Firebase comme pour la famille. Toucher la notification ouvrirait la grosse image avec la voix.
- [ ] **Mode nuit** : écran sombre le soir, et des notifications plus discrètes pour les besoins non urgents la nuit.
- [ ] **Tableau de suivi** : à quelles heures il demande de l'aide, et ce qu'il demande le plus (utile pour le médecin ou l'orthophoniste).

## Phase 5 : optionnelle, Claude côté serveur uniquement

Rien d'indispensable. Les applis restent sans Claude, et seul le Google Sheet serait lu :
- un **bilan hebdomadaire** envoyé à la famille, par une tâche planifiée de Claude qui lit le Sheet : ce qu'il a demandé le plus, aux heures où il a besoin d'aide, les envies en attente depuis longtemps ;
- transformer la liste de courses en **panier de drive** (Leclerc, Carrefour…) ;
- proposer de nouvelles tuiles d'après ce que la famille note à la main.

## Limites à connaître

- Ce **n'est pas** un bouton d'alerte médicale. Sans réseau ou sans batterie, rien ne part. Pour les vraies urgences : le 15 ou le 112, ou une téléassistance.
- Les notifications passent par Firebase (Google, gratuit). Sur iPhone, il faut iOS 16.4 ou plus et l'appli famille sur l'écran d'accueil.
  Elles ont toutes le son standard : pas de son spécial pour l'urgent.
- Le serveur Google gratuit suffit très largement pour une famille, avec des milliers de demandes par jour possibles.
