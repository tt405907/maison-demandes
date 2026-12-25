# Reprise : état au 24/12/2026

Résumé du travail fait sur l'appli de Rikki dans une conversation Claude ouverte pour la boutique Shopify, pour pouvoir
continuer ici. Aucun secret dans ce fichier : le dépôt est public (GitHub Pages).

## Versions (règle du propriétaire, 24/12)

- **V0** = étiquette Git `v0`, sur `main` : la version présentée à la famille le 24/12 au soir.
- **`main` = ce que la famille utilise** (GitHub Pages publie `main`). On n'y touche plus sans le feu vert du propriétaire.
- **Tout nouveau travail se fait sur la branche `dev`** (version de développement : V0.5, V0.6… selon l'ampleur).
- Le passage en production (fusion de `dev` dans `main`, nouvelle étiquette) se fait **uniquement quand le propriétaire le demande**.
- Pareil pour le serveur : le `Code.gs` collé dans Apps Script reste celui de la V0. Un `Code.gs` modifié sur `dev` ne se colle qu'au passage en production.

## L'appli en deux mots

- Rikki, le beau-père, a eu un AVC : il parle très mal et comprend surtout les images. Il lit l'anglais lentement.
  L'appli lit à voix haute ce qu'il touche. Il utilise surtout un grand iPad, et toute la famille a un iPhone.
- **Pages statiques sur GitHub Pages** (`tt405907.github.io/maison-demandes`) :
  - `index.html` pour lui (anglais par défaut) ;
  - `famille.html` pour la famille (français).
- **Serveur** : Google Apps Script lié à un Google Sheet (`serveur/Code.gs`), avec les onglets Catalogue, Demandes,
  Reglages et Archive. Les notifications passent par **Firebase** (ntfy.sh retiré le 24/12).
- **Exigence du propriétaire** : aucun compte et aucun Claude dans l'appli, juste un lien.
  - Le lien contient `?s=<adresse /exec>&k=<clé>`. Il est dans le QR de l'affiche `Bureau\Rikki Access\rikki-access-famille.png`.
  - Toute la famille partage le même lien. Chacun donne son prénom une fois par appareil, et ses actions sont signées de ce prénom.
- **Git** : `git` n'est pas dans le PATH. Utiliser `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
  Claude peut commiter mais pas pousser : c'est le propriétaire qui pousse, avec GitHub Desktop.

## Fait le 24/12

1. **Vérification avant de donner l'appli** : 14 tests serveur (15 depuis Firebase) réussis, tests navigateur réussis, aucune erreur JavaScript.
   - Pour lancer les tests navigateur, il faut `playwright-core` (absent du dépôt). L'installer à part, puis :
     `$env:PLAYWRIGHT="<chemin>\node_modules\playwright-core"; node tests/navigateur.test.js <dossier-captures>`.
2. **« For later »** (commit 06a743a) : seulement les endroits où il demande à aller, dans cet ordre :
   - Cap 3000, Carrefour, Apple Store ;
   - The sea et Boat (pictogrammes ARASAAC, `images/mer.jpg` et `images/bateau.jpg`) ;
   - Doctor, Haircut, Clothes ;
   - Villa Verde (tuile texte verte) ;
   - The Shop at Home (ancien « English Shop », drapeau anglais).
   - Darty, Ubaldi, banque, taxi, chaussons, chargeur, journal, film, promenade et « appeler » sont retirés.
   - **Le Sheet en ligne est mis à jour aussi** : fait par l'API de l'appli (actions `etat` et `catalogue`).
     Les anciennes tuiles sont passées en `actif = FALSE`.
   - Défaut : Vêtements, Coiffeur et Docteur s'affichent avant Cap 3000, car leurs lignes existaient déjà dans le Sheet.
     Pour corriger l'ordre, déplacer les lignes à la main dans l'onglet Catalogue.

## Notifications Firebase (24/12, suite)

- **Cause de la panne** : ntfy.sh répondait `429 daily message quota reached`. Le quota (250 par jour) est compté par adresse IP,
  et Apps Script partage ses adresses avec d'autres scripts. Le lien famille n'y était pour rien.
- **Remplacement** : Firebase Cloud Messaging (projet `rikki-app-65592`), envoi direct à l'appli famille installée.
  - `notifications.js` : bouton ⚙️ Plus → « Activer les notifications », jeton renouvelé une fois par jour.
  - `sw.js` : affichage (`push`) et ouverture de l'appli au toucher (`notificationclick`).
  - `Code.gs` : onglet `Abonnes`, actions `abonner` / `desabonner`, jeton Google signé avec le compte de service, appareils périmés retirés,
    « X s'en occupe » pas renvoyé à X.
  - Notifications sans emoji : titre « Rikki » (« Rikki · URGENT » pour l'urgent), le texte seul en dessous.
- **ntfy entièrement retiré** à la demande du propriétaire, avant l'essai sur un vrai iPhone : envoi, bloc de secours, canal (`TOPIC`),
  réglage `LIEN_FAMILLE`. Les lignes `LIEN_FAMILLE` et la propriété `TOPIC` peuvent rester ou être supprimées à la main : elles ne servent plus.
  - Clé secrète : propriété du script `FCM_COMPTE_SERVICE` (fait par le propriétaire le 24/12).
- **À faire** : vérifier que la notification de test arrive sur un vrai iPhone, puis faire activer chaque membre de la famille.
- **Notifications sur son iPad** : mises de côté (voir `ROADMAP.md`).

## Comptes de la famille (24/12, suite)

- Demandé par le propriétaire : prénom + code à 4 chiffres, liste des inscrits à la connexion, pas de doublons. « Code oublié » : plus tard.
- `Code.gs` : onglets `Comptes` (empreinte SHA-256 salée du code, essais, blocage) et `Sessions` (un jeton par appareil).
  Actions `creerCompte`, `connexion`, `deconnexion`. `identifier_` remplace `par` / `de` / `prenom` par le prénom de la session ;
  `presence`, `message`, `abonner` et une demande « de » quelqu'un sont refusées sans session. 5 codes faux : 15 min de blocage.
- Appli : écran « Qui es-tu ? » (`famille.js`, `ecranConnexion`), pavé de chiffres, « Changer de compte » dans Plus.
  Seul l'écran famille envoie la session (`App.utiliserSession`), fixée dans chaque action de la file d'attente.
- Un appareil qui avait déjà un prénom le retrouve : connexion directe s'il existe, sinon création proposée avec ce prénom.
- Pas encore essayé en vrai (seulement en mode essai et dans les tests).

## Constaté, à faire

- **Catalogue du Sheet (24/12 au soir)** : `completerCatalogue` (Code.gs) + `CATALOGUE_VERSION` (catalogue.js) complètent le Sheet
  une fois, au premier chargement de la nouvelle version : colonne `groupe`, produits et groupes manquants (lait, pommes de terre,
  porc, agneau…), anciennes tuiles uniques cachées. Augmenter `CATALOGUE_VERSION` après tout ajout aux courses. Pas encore vu en vrai.
  Les anciens produits hors liste (jus, jambon, poisson, confiture, conserves) sont gardés tels quels.
  **Fait en vrai le 24/12 au soir** : `CATALOGUE_VERSION` est passée à 2 à la réouverture de l'appli famille.
  - **À corriger (dev)** : dans `App.rafraichir` (commun.js), si `completerCatalogue` échoue, tout le rafraîchissement échoue
    (état jamais reçu). Le mettre dans son propre try/catch et garder l'état reçu par `etat`.
- **(Ancien constat) Le catalogue du Sheet en ligne est ancien.**
  - Hors « For later », les tuiles n'ont pas les vraies photos du catalogue actuel : `catalogue-a-coller.txt` n'a jamais été collé.
  - On peut tout synchroniser par l'API, comme pour « For later ». Attention à ne pas écraser les photos que la famille aurait ajoutées.
- **Agenda** :
  - les liens Google et Outlook n'ont jamais été essayés avec un vrai lien, alors que les calendriers du propriétaire sont des Gmail ;
  - script de simulation : `scratchpad/qr/simu-agenda.js`, qui attend le lien.
- **Icône avec sa photo** : il manque `photo-rikki.jpg`.
- **Google renvoie parfois une page d'erreur HTML** quand on enchaîne les appels à l'API : espacer les appels de 2 à 3 secondes et réessayer.

## V0.5 (25/12/2026) : passage en production demandé par le propriétaire

- `dev` est fusionnée dans `main`, avec l'étiquette `v0.5`. Ordre à suivre :
  1. coller le nouveau `Code.gs` dans Apps Script ;
  2. lancer `installer` ;
  3. Déployer → Gérer les déploiements → modifier → Nouvelle version (l'adresse ne change pas) ;
  4. ensuite seulement, pousser `main` (et `dev`) avec GitHub Desktop.
- Pourquoi cet ordre : l'appli V0.5 envoie la version 3 du catalogue. Le serveur doit déjà savoir appliquer les corrections (noms, groupe Saucisses).
- La page Nouveautés montre, sous chaque produit, sa rubrique et son groupe (« Fruits & légumes › Pommes de terre ») ou « tuile à part ».

- **Images** : 8 images fausses ou floues remplacées (anciennes gardées dans `images/avant/`), 16 nouvelles photos.
  - Sources : Open Food Facts / Open Beauty Facts (carrefour.fr répond 403 aux robots), et Wikimedia pour la bonbonne de 19 L.
  - Détourage avec rembg (Python, environnement à part, pas dans le dépôt). Crédits : `images/CREDITS.md`.
- **Nouveaux groupes** : Glaces (Carte d'Or + 4 Magnum), Saucisses (Toulouse, Richmond, chipolatas, Francfort), Savon (Marseille + Palmolive).
  Le groupe Pain a maintenant 4 pains de mie Harrys : blanc et complet, avec et sans croûte. Il y a aussi la baguette.
- **`CATALOGUE_VERSION` = 3**, avec `CATALOGUE_CORRECTIONS` : nouveaux noms et groupes, appliqués seulement si la case du Sheet a encore l'ancienne valeur.
  - Attention : si une appli en version 3 parle au serveur V0, la version passe à 3 sans les corrections.
  - Dans ce cas, remettre `CATALOGUE_VERSION` à 2 dans l'onglet Reglages après avoir collé le nouveau Code.gs.
- **Notifications** (`Code.gs`) :
  - courses et « pour plus tard » : une seule notification regroupée, `NOTIF_COURSES_MINUTES` (10) après son dernier ajout ;
  - retirer ne notifie jamais ;
  - « Annulé » et « Toujours en attente » portent l'étiquette de la demande (`tag`), donc ils remplacent la notification sur l'iPhone. À vérifier sur un vrai iPhone ;
  - la tâche régulière passe à chaque minute : il faut relancer `installer` au passage en production.
- **Page Nouveautés** (`nouveautes.js`) : bandeau « Quoi de neuf ? » une fois par appareil, pastille sur Plus, historique avant → après dans ⚙️ Plus.
  À compléter à chaque nouvelle version.
- **Corrigé** : un échec de `completerCatalogue` ne bloque plus le rafraîchissement (`commun.js`).
- **Pas encore fait** : images propres aux groupes (aujourd'hui, la tuile reprend la photo du premier produit), photos de viande crue et de légumes.

## Où sont les choses

- Suite prévue : `ROADMAP.md`. Mode d'emploi d'installation : `README.md`.
- Affiches et dépliant : `affiche.html` (Plus → QR) et `depliant.html`. Le dossier `pdf/` est ignoré par Git, car ses QR contiennent la clé.
- Mode essai sans serveur : `famille.html?s=demo`. Il fait tourner le vrai `Code.gs` via `serveur/gas-mock.js`.
