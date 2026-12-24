# Maison — demandes en images

Une appli toute simple pour qu'une personne qui a du mal à parler ou à écrire puisse prévenir la famille :
elle touche une image (un thé, plus d'eau, viens me voir…), et tous les iPhones de la famille reçoivent une notification.
Elle peut aussi remplir la liste de courses et une liste « pour plus tard », en images.

- **Son écran** (`index.html`), en anglais par défaut :
  - de grosses images et une voix qui lit ce qu'il touche ;
  - il voit qui est à la maison ;
  - les messages de la famille et les rappels (médicaments…) s'affichent en grand ;
  - il peut prendre une photo de ce qu'il veut.
- **L'écran famille** (`famille.html`), en français par défaut, en 4 onglets :
  - 🔔 **Demandes** : répondre « J'arrive » ou « Fait », et dire où l'on est ;
  - 🛒 **Courses** : liste, ajouts et réserve de bonbonnes ;
  - 💬 **Messages** : lui envoyer « J'arrive dans 10 min »…, et voir quand il les a lus ;
  - ⚙️ **Plus** : modifier les images (photo, pictogramme, nom), gérer les rappels, et les liens.
- Chaque appareil choisit sa langue (🇬🇧 / 🇫🇷) avec un bouton en haut.
- Captures d'écran dans le dossier `captures/`.
- Il n'y a **aucun compte à créer** et **aucun lien avec Claude** : on ouvre juste un lien.

Comment ça marche :

```
iPad / téléphone ──┐                       ┌──> Google Sheet (catalogue, demandes, historique)
iPhones famille ───┼──> serveur Google ────┤
                   │   (Apps Script)       └──> Firebase ──> notification dans l'appli famille
```

Tout est gratuit : GitHub Pages héberge les pages, Google Apps Script sert de serveur, et Firebase (Google) envoie les notifications.

---

## Installation (environ 30 minutes, une seule fois)

### Étape 1 : le serveur Google

1. Sur [sheets.google.com](https://sheets.google.com), crée un nouveau Google Sheet nommé par exemple « Maison - demandes ».
2. Menu **Extensions → Apps Script**.
3. Efface le contenu, colle tout le fichier `serveur/Code.gs`, puis enregistre (💾).
4. En haut, choisis la fonction **`installer`** et clique sur **Exécuter**. Google demande une autorisation : accepte. S'il affiche « Google n'a pas validé cette application », clique sur **Paramètres avancés**, puis sur **Accéder à … (non sécurisé)**. C'est ton propre script.
5. Ouvre le **Journal d'exécution**. Il affiche la **CLÉ**, à coller dans l'appli : garde-la de côté.
6. Clique sur **Déployer → Nouveau déploiement** :
   - Type : roue dentée → **Application Web** ;
   - Exécuter en tant que : **Moi** ;
   - Qui a accès : **Tout le monde**. Seule la clé protège l'accès, c'est pour ça qu'elle reste dans le lien ;
   - **Déployer**, puis copie l'**URL de l'application Web**. Elle se termine par `/exec`.
7. Dans le Sheet, onglet **Reglages**, remplace `Il` par son prénom dans la ligne `NOM`.

> Si tu modifies `Code.gs` plus tard : **Déployer → Gérer les déploiements → ✏️ → Version : Nouvelle version**.
> L'adresse `/exec` ne change pas.

### Étape 2 : mettre les pages en ligne (GitHub Pages)

1. Dans GitHub Desktop : **File → Add local repository**, puis choisis le dossier `maison-demandes`.
2. **Publish repository**, en **décochant** « Keep this code private ». GitHub Pages est gratuit pour les dépôts publics, et le code ne contient aucun secret.
3. Sur github.com, dans le dépôt : **Settings → Pages → Branch : `main` / `(root)` → Save**.
4. Une à deux minutes plus tard, l'adresse apparaît. Elle ressemble à `https://<ton-pseudo>.github.io/maison-demandes/`.

### Étape 3 : relier l'appli au serveur et partager les liens

1. Sur ton iPhone, ouvre `https://<ton-pseudo>.github.io/maison-demandes/famille.html`.
2. Colle l'**adresse `/exec`** et la **CLÉ**, puis touche **Valider**. Indique ton prénom.
3. Dans **⚙️ Plus → Liens à partager**, il y a deux liens :
   - le **lien famille**, pour chaque membre de la famille ;
   - le **lien pour sa tablette / son téléphone**.

   Pour chacun, le bouton **QR** affiche un QR code en grand. L'autre personne le vise avec l'appareil photo de son iPhone, touche le lien qui apparaît, et l'appli s'ouvre déjà connectée. Le bouton **Partager** envoie le même lien par WhatsApp, SMS…

   Sous le QR code, **Affiche A4 à imprimer** ouvre une affiche prête à encadrer : en anglais (vert) pour lui, en français (bleu) pour la famille. Touche le bas de l'affiche pour écrire un petit mot, puis **Imprimer** (A4, échelle 100 %). Attention : si tu changes la clé (`changerCle`), les affiches déjà imprimées ne marchent plus.

### Les comptes de la famille (prénom + code à 4 chiffres)

À la première ouverture de l'appli famille, chacun voit **« Qui es-tu ? »** avec la liste des inscrits :
- on touche son prénom et on tape son **code à 4 chiffres**. L'appareil s'en souvient : on ne retape le code que sur un nouvel appareil ;
- **« Je ne suis pas dans la liste »** : on écrit son prénom et on choisit son code, deux fois. Un prénom déjà inscrit est refusé (même avec d'autres majuscules ou accents).

Le serveur ne croit jamais le prénom envoyé par l'appareil : il le reprend du compte connecté. Personne ne peut donc répondre « J'arrive » au nom d'un autre.
- Le code n'est pas gardé en clair : l'onglet **Comptes** du Sheet n'en contient qu'une empreinte.
- Après **5 codes faux**, le compte est bloqué **15 minutes**.
- **Code oublié** : supprime la ligne de la personne dans l'onglet **Comptes**. Elle pourra recréer son compte avec le même prénom.
- **Déconnecter un appareil perdu** : supprime sa ligne dans l'onglet **Sessions**.
- Dans l'appli : ⚙️ Plus → Réglages → **Changer de compte**.

Son écran (iPad, téléphone) n'a pas de compte : rien ne change pour lui.

### Étape 4 : les notifications sur chaque iPhone

Les notifications arrivent directement dans l'appli famille, par Firebase (gratuit). Toucher une notification ouvre l'appli.

1. Côté serveur, une seule fois : sur [console.firebase.google.com](https://console.firebase.google.com), projet « Rikki APP » → ⚙️ Paramètres du projet → **Comptes de service** → **Générer une nouvelle clé privée**. Copie tout le contenu du fichier `.json` dans Apps Script → ⚙️ Paramètres du projet → **Propriétés du script**, propriété `FCM_COMPTE_SERVICE`. Ce fichier est secret : il ne va jamais dans le dépôt.
2. Sur chaque iPhone (iOS 16.4 ou plus) : ouvre l'appli famille **depuis son icône de l'écran d'accueil**, puis ⚙️ Plus → **Activer les notifications** → Autoriser. Une notification de test arrive tout de suite.
3. La liste des appareils inscrits est dans l'onglet **Abonnes** du Sheet. Un iPhone qui ne répond plus en est retiré tout seul.
4. Pour recevoir les alertes en mode Concentration, autorise l'appli « Famille » dans **Réglages → Concentration**.

Pour vérifier, lance **`testerNotification`** dans Apps Script : chaque iPhone inscrit reçoit « Les notifications marchent ! ». Le journal d'exécution indique à combien d'appareils c'est parti.

La configuration Firebase publique (dans `notifications.js`) n'est pas secrète.

### Étape 5 : installer l'appli sur son iPad et son téléphone

1. Ouvre le **lien pour sa tablette** dans **Safari**. Le plus simple : depuis ton iPhone, **QR** du lien pour sa tablette, et tu le scannes avec l'appareil photo de son iPad.
2. Touche **Partager ⬆️ → Sur l'écran d'accueil**. L'icône verte « Rikki App » apparaît, et l'appli s'ouvre en plein écran comme une vraie appli.
3. Fais pareil sur son téléphone.
4. Optionnel, mais très utile : **Accès guidé**, dans Réglages → Accessibilité → Accès guidé. On triple-clique pour verrouiller l'iPad sur l'appli, et il ne peut plus en sortir par erreur.

---

## Afficher un calendrier Apple (rendez-vous)

1. Sur l'iPhone qui tient l'agenda : **Calendrier → Calendriers → ⓘ** à côté du calendrier → active **Calendrier public** → **Partager le lien** (il commence par `webcal://`).
2. Dans l'appli famille : **⚙️ Plus → Agenda**, colle le lien et touche **Enregistrer**.
3. Son écran montre alors en grand les rendez-vous d'**aujourd'hui** et de **demain** (il touche une ligne pour l'entendre). L'écran famille montre les **8 prochains jours**.

Le serveur relit le calendrier toutes les 10 minutes. Tout ce qui est dans ce calendrier devient visible : mieux vaut un calendrier dédié à ses rendez-vous. Le lien reste dans l'onglet **Reglages** (ligne `AGENDA`).

## Modifier les images, les produits, les messages et les rappels

Le plus simple est de passer par **l'écran famille → ⚙️ Plus**. Touche une image pour :
- la renommer en français et en anglais ;
- la cacher, ou la rendre urgente ;
- lui donner une **photo**, prise avec l'iPhone, ou un **pictogramme ARASAAC**, une banque d'images faites pour les personnes qui ont du mal à parler.

Les photos sont réduites et rangées dans l'onglet `Photos` du Sheet. Le même écran permet aussi de créer les **rappels** : heure, jours, image.

Tout est aussi modifiable directement dans le **Google Sheet**, onglet **Catalogue** :

| colonne | rôle |
|---|---|
| `id` | un mot unique sans espace (ex. `yaourt`) |
| `type` | `maintenant` (notification tout de suite), `courses`, `envie` (pour plus tard) ou `message` (message de la famille vers lui) |
| `cat` | rubrique : `besoins`, `boire`, `viande`, `frais`, `fruits`, `epicerie`, `plaisirs`, `maison`, `envies`, `messages` |
| `emoji` | l'image par défaut (ex. 🥣) |
| `image` | vide, une photo (`p_…`) ou l'adresse d'un pictogramme (`https://…`) |
| `fr` / `en` | le nom en français / en anglais |
| `urgent` | `TRUE` = tuile rouge + notification prioritaire |
| `actif` | `FALSE` pour cacher une tuile sans la supprimer |

Les iPad et les iPhones prennent les changements en compte en 10 à 20 secondes.

## Réglages du serveur (onglet Reglages)

- `NOM` : son prénom dans les notifications.
- `LANGUE_NOTIFICATIONS` : `fr` ou `en`.
- `RELANCE_MINUTES` et `RELANCES_MAX` : une demande sans réponse est renvoyée toutes les 10 minutes, 3 fois au maximum.
- `HEURE_RESUME` : chaque soir à cette heure, la liste des courses en attente est envoyée. Après un changement, relance `installer`.
- `RAPPEL_ALERTE_MINUTES` : un rappel non validé par lui au bout de 20 minutes prévient la famille.
- `STOCK_BONBONNES` et `SEUIL_BONBONNES` gèrent la réserve de bonbonnes :
  - « Bonbonne vide » enlève une bonbonne de la réserve ;
  - quand il en reste 1 ou moins, la « Bonbonne d'eau » s'ajoute toute seule aux courses ;
  - on corrige la réserve avec − / + dans l'onglet Courses.

## Mettre à jour plus tard

- **Pages** (`*.html`, `*.js`, `style.css`) : commit et push dans GitHub Desktop. Les iPad et iPhones prennent la nouvelle version à la prochaine ouverture.
- **Serveur** (`serveur/Code.gs`) :
  1. recolle le fichier dans Apps Script ;
  2. lance **`installer`** : il ajoute les onglets et réglages manquants, sans rien effacer ;
  3. **Déployer → Gérer les déploiements → ✏️ → Nouvelle version**.

## Sécurité

- Le lien contient la clé. Ne le partage qu'avec la famille. Si un lien est diffusé par erreur, lance `changerCle` dans Apps Script, puis renvoie les nouveaux liens.
- La clé du compte de service Firebase (`FCM_COMPTE_SERVICE`) permet d'envoyer des notifications : elle reste dans Apps Script, jamais dans le dépôt.
- ⚠️ **Ce n'est pas un système d'alerte médicale.** S'il n'y a pas de réseau, rien ne part. En cas d'urgence, appelez le 15 ou le 112.

## Tester sans rien installer

Une fois les pages en ligne (étape 2), ouvre `…/famille.html?s=demo` ou `…/index.html?s=demo`. Tu peux aussi toucher **Essayer sans serveur** sur l'écran d'installation.
- Le vrai code du serveur tourne alors dans le navigateur, avec un faux Google Sheet.
- Les notifications ne partent pas : elles s'affichent en bas de l'écran.
- Ouvre les deux pages sur le même appareil pour jouer les deux rôles.

## Tests (pour le développement)

- `node tests/serveur.test.js` : teste `serveur/Code.gs` avec une imitation des services Google (`serveur/gas-mock.js`).
- `node tests/navigateur.test.js` : parcours complet dans Microsoft Edge. Il demande `playwright-core`, via `npm i playwright-core`. Avec `npm i jsqr` en plus, il vérifie aussi le contenu des QR codes.

## Crédits

- Police **Lexend** (dossier `polices/`), conçue pour faciliter la lecture : SIL Open Font License.
- Pictogrammes **ARASAAC** (Sergio Palao, gouvernement d'Aragon) : CC BY-NC-SA, usage non commercial.

