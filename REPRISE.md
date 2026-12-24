# Reprise : état au 24/12/2026

Résumé du travail fait sur l'appli de Rikki dans une conversation Claude ouverte pour la boutique Shopify, pour pouvoir
continuer ici. Aucun secret dans ce fichier : le dépôt est public (GitHub Pages).

## L'appli en deux mots

- Rikki, le beau-père, a eu un AVC : il parle très mal et comprend surtout les images. Il lit l'anglais lentement.
  L'appli lit à voix haute ce qu'il touche. Il utilise surtout un grand iPad, et toute la famille a un iPhone.
- **Pages statiques sur GitHub Pages** (`tt405907.github.io/maison-demandes`) :
  - `index.html` pour lui (anglais par défaut) ;
  - `famille.html` pour la famille (français).
- **Serveur** : Google Apps Script lié à un Google Sheet (`serveur/Code.gs`), avec les onglets Catalogue, Demandes,
  Reglages et Archive. Les notifications passent par **ntfy.sh**.
- **Exigence du propriétaire** : aucun compte et aucun Claude dans l'appli, juste un lien.
  - Le lien contient `?s=<adresse /exec>&k=<clé>`. Il est dans le QR de l'affiche `Bureau\Rikki Access\rikki-access-famille.png`.
  - Toute la famille partage le même lien. Chacun donne son prénom une fois par appareil, et ses actions sont signées de ce prénom.
- **Git** : `git` n'est pas dans le PATH. Utiliser `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`.
  Claude peut commiter mais pas pousser : c'est le propriétaire qui pousse, avec GitHub Desktop.

## Fait le 24/12

1. **Vérification avant de donner l'appli** : 14 tests serveur réussis, tests navigateur réussis, aucune erreur JavaScript.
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
3. **Alertes ntfy** (commit ae853bb), dans l'appli famille, Plus → « Recevoir les alertes sur l'iPhone » :
   - bouton **Ouvrir dans ntfy** et bouton **QR**, qui ouvrent `ntfy://ntfy.sh/<canal>?display=<nom>` ;
   - le canal reste copiable (bouton Copier).
   - La doc ntfy ne promet ce lien que sur Android. **Pas encore essayé sur iPhone.**

## Notifications Firebase (24/12, suite)

- **Cause de la panne** : ntfy.sh répondait `429 daily message quota reached`. Le quota (250 par jour) est compté par adresse IP,
  et Apps Script partage ses adresses avec d'autres scripts. Le lien famille n'y était pour rien.
- **Remplacement** : Firebase Cloud Messaging (projet `rikki-app-65592`), envoi direct à l'appli famille installée.
  - `notifications.js` : bouton ⚙️ Plus → « Activer les notifications », jeton renouvelé une fois par jour.
  - `sw.js` : affichage (`push`) et ouverture de l'appli au toucher (`notificationclick`).
  - `Code.gs` : onglet `Abonnes`, actions `abonner` / `desabonner`, jeton Google signé avec le compte de service, appareils périmés retirés,
    « X s'en occupe » pas renvoyé à X. ntfy continue en secours.
  - Clé secrète : propriété du script `FCM_COMPTE_SERVICE` (fait par le propriétaire le 24/12).
- **À faire** : coller le nouveau `Code.gs` puis déployer une nouvelle version, pousser sur GitHub, activer sur chaque iPhone, et essayer en vrai.
  Pas encore essayé sur un vrai iPhone.

## Constaté, à faire

- **Le catalogue du Sheet en ligne est ancien.**
  - Hors « For later », les tuiles n'ont pas les vraies photos du catalogue actuel : `catalogue-a-coller.txt` n'a jamais été collé.
  - On peut tout synchroniser par l'API, comme pour « For later ». Attention à ne pas écraser les photos que la famille aurait ajoutées.
- **`LIEN_FAMILLE`** (onglet Reglages, colonne `valeur`) : y coller le lien famille. Sans lui, toucher une notification ouvre ntfy au lieu de l'appli.
  - Sur iPhone, même avec le lien, la notification ouvre **Safari** et pas l'icône de l'écran d'accueil (limite d'Apple).
  - Pour arriver directement dans l'appli, il faudrait des notifications Web Push envoyées par l'appli elle-même (iOS 16.4 et plus).
    C'est un gros changement côté serveur, pas encore lancé.
- **Historique ntfy disparu** : rien n'a changé côté serveur, le canal est le même.
  - L'historique est rattaché à l'abonnement : en se réabonnant (l'option « autre serveur » a été activée puis retirée), on repart d'une liste vide.
  - ntfy.sh ne garde les messages que 12 heures environ.
  - Pour vérifier : lancer `testerNotification` dans Apps Script.
- **Agenda** :
  - les liens Google et Outlook n'ont jamais été essayés avec un vrai lien, alors que les calendriers du propriétaire sont des Gmail ;
  - script de simulation : `scratchpad/qr/simu-agenda.js`, qui attend le lien.
- **Icône avec sa photo** : il manque `photo-rikki.jpg`.
- **Google renvoie parfois une page d'erreur HTML** quand on enchaîne les appels à l'API : espacer les appels de 2 à 3 secondes et réessayer.

## Où sont les choses

- Suite prévue : `ROADMAP.md`. Mode d'emploi d'installation : `README.md`.
- Affiches et dépliant : `affiche.html` (Plus → QR) et `depliant.html`. Le dossier `pdf/` est ignoré par Git, car ses QR contiennent la clé.
- Mode essai sans serveur : `famille.html?s=demo`. Il fait tourner le vrai `Code.gs` via `serveur/gas-mock.js`.
