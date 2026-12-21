# Maison — demandes en images

Une appli toute simple pour qu'une personne qui a du mal à parler ou à écrire puisse prévenir la famille :
elle touche une image (un thé, plus d'eau, viens me voir…), et tous les iPhones de la famille reçoivent une notification.
Elle peut aussi remplir la liste de courses et une liste « pour plus tard », en images.

- **Son écran** : `index.html`, en anglais par défaut, avec de grosses images et une voix qui lit ce qu'il touche.
- **L'écran famille** : `famille.html`, en français par défaut. On y voit les demandes et on répond « J'arrive », « Acheté »…
- Chaque appareil choisit sa langue (🇬🇧 / 🇫🇷) avec un bouton en haut.
- Il n'y a **aucun compte à créer** et **aucun lien avec Claude** : on ouvre juste un lien.

Comment ça marche :

```
iPad / téléphone ──┐                       ┌──> Google Sheet (catalogue, demandes, historique)
iPhones famille ───┼──> serveur Google ────┤
                   │   (Apps Script)       └──> ntfy.sh ──> notification sur chaque iPhone
```

Tout est gratuit : GitHub Pages héberge les pages, Google Apps Script sert de serveur, et ntfy envoie les notifications.

---

## Installation (environ 30 minutes, une seule fois)

### Étape 1 : le serveur Google

1. Sur [sheets.google.com](https://sheets.google.com), crée un nouveau Google Sheet nommé par exemple « Maison - demandes ».
2. Menu **Extensions → Apps Script**.
3. Efface le contenu, colle tout le fichier `serveur/Code.gs`, puis enregistre (💾).
4. En haut, choisis la fonction **`installer`** et clique sur **Exécuter**. Google demande une autorisation : accepte. S'il affiche « Google n'a pas validé cette application », clique sur **Paramètres avancés**, puis sur **Accéder à … (non sécurisé)**. C'est ton propre script.
5. Ouvre le **Journal d'exécution**. Il affiche deux informations, à garder de côté :
   - la **CLÉ**, à coller dans l'appli ;
   - le **CANAL ntfy**, pour recevoir les notifications.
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
3. Dans **⚙️ Réglages**, deux boutons **Partager** envoient les liens (par WhatsApp, SMS…) :
   - le **lien famille**, pour chaque membre de la famille ;
   - le **lien pour sa tablette / son téléphone**.
4. Mets ce lien famille (avec `?s=…&k=…`) dans l'onglet **Reglages**, ligne `LIEN_FAMILLE`. Toucher une notification ouvrira alors directement l'appli.

### Étape 4 : les notifications sur chaque iPhone

1. Installe **ntfy** depuis l'App Store. C'est gratuit et sans compte.
2. Touche **+**, puis colle le **CANAL** (par ex. `maison-xxxxxxxxxxxxxx`) et **Subscribe**.
3. Autorise les notifications.
4. Dans Apps Script, lance **`testerNotification`** : tous les iPhones doivent recevoir « 👋 Les notifications marchent ! ».
5. Conseil : dans **Réglages iPhone → Concentration**, ajoute ntfy aux applis autorisées, pour recevoir les alertes même en mode Ne pas déranger.

### Étape 5 : installer l'appli sur son iPad et son téléphone

1. Ouvre le **lien pour sa tablette** dans **Safari**.
2. Touche **Partager ⬆️ → Sur l'écran d'accueil**. L'icône verte « Home help » apparaît, et l'appli s'ouvre en plein écran comme une vraie appli.
3. Fais pareil sur son téléphone.
4. Optionnel, mais très utile : **Accès guidé**, dans Réglages → Accessibilité → Accès guidé. On triple-clique pour verrouiller l'iPad sur l'appli, et il ne peut plus en sortir par erreur.

---

## Modifier les images et les produits

Tout se fait dans le **Google Sheet**, onglet **Catalogue**, et l'appli de Google Sheets sur iPhone suffit :

| colonne | rôle |
|---|---|
| `id` | un mot unique sans espace (ex. `yaourt`) |
| `type` | `maintenant` (notification tout de suite), `courses` ou `envie` (pour plus tard) |
| `cat` | rubrique : `besoins`, `boire`, `viande`, `frais`, `fruits`, `epicerie`, `plaisirs`, `maison`, `envies` |
| `emoji` | l'image (ex. 🥣) |
| `fr` / `en` | le nom en français / en anglais |
| `urgent` | `TRUE` = tuile rouge + notification prioritaire |
| `actif` | `FALSE` pour cacher une tuile sans la supprimer |

Les iPad et les iPhones prennent les changements en compte en 10 à 20 secondes.

## Réglages du serveur (onglet Reglages)

- `NOM` : son prénom dans les notifications.
- `LANGUE_NOTIFICATIONS` : `fr` ou `en`.
- `RELANCE_MINUTES` et `RELANCES_MAX` : une demande sans réponse est renvoyée toutes les 10 minutes, 3 fois au maximum.
- `HEURE_RESUME` : chaque soir à cette heure, la liste des courses en attente est envoyée. Après un changement, relance `installer`.

## Sécurité

- Le lien contient la clé. Ne le partage qu'avec la famille. Si un lien est diffusé par erreur, lance `changerCle` dans Apps Script, puis renvoie les nouveaux liens.
- Le nom du canal ntfy sert de mot de passe pour les notifications. Garde-le dans la famille.
- ⚠️ **Ce n'est pas un système d'alerte médicale.** S'il n'y a pas de réseau, rien ne part. En cas d'urgence, appelez le 15 ou le 112.

## Tester sans rien installer

Ouvre `index.html` ou `famille.html` et touche **Essayer sans serveur (mode essai)**. Tout reste dans l'appareil, et rien n'est envoyé.
