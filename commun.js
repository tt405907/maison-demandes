// Code partagé par l'écran « lui » (index.html) et l'écran « famille » (famille.html).
// Aucun lien avec Claude : la page parle uniquement au petit serveur Google Apps Script de la famille.

const TEXTES = {
  fr: {
    envoye: 'C\'est envoyé !',
    envoyeVoix: 'C\'est envoyé.',
    quelquUnArrive: 'La famille est prévenue',
    annuler: 'Annuler',
    ok: 'OK',
    annule: 'Annulé',
    enAttente: 'Envoyé, en attente',
    arrive: '{par} arrive',
    noteePar: 'Noté par {par}',
    fait: 'Fait',
    courses: 'Courses',
    maListe: 'Ma liste',
    plusTard: 'Pour plus tard',
    retour: 'Retour',
    ajouteCourses: 'Ajouté aux courses',
    retireCourses: 'Retiré de la liste',
    ajoutePlusTard: 'Gardé pour plus tard',
    listeVide: 'La liste est vide',
    pasDeReseau: 'Pas de réseau : ce sera envoyé dès que possible.',
    modeEssai: 'Mode essai : rien n\'est envoyé aux téléphones.',
    voix: 'Voix',
    taille: 'Taille',
    prendrePhoto: 'Prendre une photo',
    photoEnvoyee: 'Photo envoyée',
    messageDe: 'Message de {de}',
    rappel: 'Rappel',
    cEstFait: 'C\'est fait',
    quiEstLa: 'Qui est là ?',
    presences: { maison: 'Dans le coin', travail: 'Au travail', courses: 'En courses', route: 'Sur la route', dort: 'Dort', absent: 'En voyage' },
    // Famille
    titreFamille: 'Famille',
    onglets: { demandes: 'Demandes', courses: 'Courses', agenda: 'Agenda', plus: 'Plus' },
    agendaRelier: 'Relier son calendrier',
    agendaDe: 'Calendrier de {nom}',
    sonCalendrier: 'Son calendrier',
    quelCalendrierSon: 'Quel calendrier utilise-t-il ?',
    pasEncoreRelie: 'Pas encore relié. Ça se fait sur son iPad : garde le doigt 2 secondes sur le bouton réglages, à côté de l\'heure.',
    choisis: 'Touche ce qu\'il faut acheter',
    ongletAccueil: 'Accueil',
    enVoyageNon: 'Je pars en voyage',
    enVoyageOui: 'En voyage · toucher au retour',
    maintenant: 'À faire maintenant',
    rienMaintenant: 'Aucune demande en cours',
    rappelsDuJour: 'Rappels du jour',
    jArrive: 'J\'arrive',
    cestNote: 'C\'est noté',
    achete: 'Acheté',
    ajouter: 'Ajouter',
    ajouterCourses: 'Ajouter aux courses',
    historique: 'Historique',
    jeSuis: 'Je suis :',
    tonPrenom: 'Ton prénom',
    enregistrer: 'Enregistrer',
    quiEsTu: 'Qui es-tu ?',
    quiEsTuAide: 'Touche ton prénom, puis tape ton code à 4 chiffres.',
    pasDansLaListe: 'Je ne suis pas dans la liste',
    dejaInscrit: 'Déjà inscrit ? Choisis ton prénom :',
    choisisPrenom: '— Choisir mon prénom —',
    ouNouveau: 'ou, si tu n\'es pas dans la liste :',
    premierCompte: 'Personne n\'est encore inscrit. Crée ton compte : ton prénom et un code à 4 chiffres.',
    tonCode: 'Ton code',
    codePour: 'Code de {prenom}',
    nouveauCompte: 'Créer mon compte',
    choisisCode: 'Choisis un code à 4 chiffres',
    confirmeCode: 'Tape-le une deuxième fois',
    codesDifferents: 'Les deux codes ne sont pas pareils. Recommence.',
    codeFaux: 'Ce n\'est pas le bon code.',
    compteBloque: 'Trop d\'essais : attends 15 minutes avant de réessayer.',
    prenomPris: 'Ce prénom est déjà inscrit. Choisis-le dans la liste.',
    prenomVide: 'Écris ton prénom.',
    compteInconnu: 'Ce compte n\'existe plus.',
    connexionImpossible: 'Connexion impossible. Vérifie le réseau et réessaie.',
    retour: 'Retour',
    effacer: 'Effacer',
    changerCompte: 'Changer de compte',
    sessionPerdue: 'Reconnecte-toi avec ton code.',
    ancienPrenom: 'Tu étais « {prenom} » sur cet appareil : crée ton code pour garder ce prénom.',
    supprimer: 'Supprimer',
    fermer: 'Fermer',
    reserve: 'Bonbonnes pleines en réserve',
    envoyerMessage: 'Lui envoyer un message',
    messagesEnvoyes: 'Messages envoyés',
    vuParLui: 'Vu',
    pasEncoreVu: 'Pas encore vu',
    messageEnvoye: 'Message envoyé',
    catalogueTitre: 'Images et produits',
    catalogueAide: 'Touche une image pour la modifier : nom, photo, pictogramme, cacher…',
    nouvelleImage: 'Nouvelle image',
    rappelsTitre: 'Rappels (médicaments, rendez-vous…)',
    rappelsAide: 'À l\'heure prévue, le rappel s\'affiche en grand sur son écran. Sans réponse, la famille est prévenue.',
    nouveauRappel: 'Nouveau rappel',
    type: 'Type',
    types: { maintenant: 'Besoin immédiat', courses: 'Courses', envie: 'Pour plus tard', message: 'Message pour lui' },
    rubrique: 'Rubrique',
    emoji: 'Emoji',
    image: 'Image',
    photo: 'Photo',
    pictogramme: 'Pictogramme',
    sansImage: 'Emoji seul',
    nomFr: 'Nom en français',
    nomEn: 'Nom en anglais',
    urgent: 'Urgent (notification prioritaire)',
    visible: 'Visible',
    masque: 'masqué',
    heure: 'Heure',
    jours: 'Jours',
    tousLesJours: 'tous les jours',
    nomsJours: { lun: 'L', mar: 'M', mer: 'M', jeu: 'J', ven: 'V', sam: 'S', dim: 'D' },
    rechercher: 'Chercher',
    rechercheArasaac: 'Mot à chercher (ex. : yaourt)',
    creditArasaac: 'Pictogrammes : Sergio Palao, ARASAAC (CC BY-NC-SA), gouvernement d\'Aragon.',
    nouveautes: 'Nouveautés',
    nouveau: 'Nouveau',
    tuileAPart: 'tuile à part',
    nouveautesAide: 'Ce qui a changé dans l\'appli, version par version.',
    quoiDeNeuf: 'Quoi de neuf ?',
    voir: 'Voir',
    imagesAmeliorees: 'Images améliorées',
    nouveauxProduits: 'Nouveaux produits',
    avant: 'Avant',
    apres: 'Après',
    aucunResultat: 'Aucun résultat',
    photoTropLourde: 'Photo impossible à préparer',
    push: 'Notifications sur cet appareil',
    pushAide: 'Les demandes de {nom} arrivent directement dans cette appli. Toucher la notification ouvre l\'appli.',
    pushActiver: 'Activer les notifications',
    pushActif: '✅ Notifications activées sur cet appareil',
    pushTester: 'Envoyer un test',
    pushCouper: 'Désactiver',
    pushEnCours: 'Activation…',
    pushInstaller: 'Pour recevoir les notifications, ajoute d\'abord l\'appli à l\'écran d\'accueil : dans Safari, touche Partager ⬆️ puis « Sur l\'écran d\'accueil », et ouvre l\'appli depuis l\'icône.',
    pushImpossible: 'Cet appareil ne peut pas recevoir les notifications de l\'appli (iPhone : iOS 16.4 ou plus récent).',
    pushRefuse: 'Les notifications sont bloquées. Va dans Réglages → Notifications → Famille, et autorise-les.',
    pushErreur: 'Activation impossible. Vérifie le réseau et réessaie.',
    pushServeur: 'Le serveur n\'est pas encore relié à Firebase : les notifications partiront dès qu\'il le sera.',
    pushInscrits: 'Inscrits : {liste}',
    copier: 'Copier',
    copie: 'Copié !',
    reglages: 'Réglages',
    liens: 'Liens à partager',
    lienLui: 'Lien pour sa tablette / son téléphone',
    lienFamille: 'Lien pour la famille',
    partager: 'Partager',
    qrLui: 'QR code pour lui',
    qrFamille: 'QR code pour la famille',
    qrAide: 'Ouvre l\'appareil photo de l\'iPhone ou de l\'iPad, vise ce code, puis touche le lien qui apparaît. L\'appli s\'ouvre déjà connectée.',
    qrEnsuite: 'Ensuite, sur iPhone (Safari) : Partager ⬆️ → Sur l\'écran d\'accueil. Sur Android (Chrome) : les 3 petits points → Ajouter à l\'écran d\'accueil.',
    qrAttention: 'Ce code donne accès à l\'appli : ne le montre qu\'à la famille.',
    qrAffiche: 'Affiche A4 à imprimer',
    aujourdhui: 'Aujourd\'hui',
    demain: 'Demain',
    toute: 'Toute la journée',
    agenda: 'Agenda',
    agendaSemaine: 'Agenda des 8 jours',
    agendaVide: 'Rien de prévu cette semaine.',
    agendaAide: 'Sur l\'iPhone : Calendrier → Calendriers → ⓘ à côté du calendrier → « Calendrier public » → Partager le lien. Colle ce lien ici : ses rendez-vous s\'affichent sur son écran et ici.',
    agendaLien: 'Lien du calendrier (webcal://…)',
    agendaChanger: 'Changer le calendrier',
    agendaRetirer: 'Ne plus afficher',
    agendaRelie: 'Calendrier relié · {n} rendez-vous',
    reglagesTitre: 'Réglages',
    maintenirReglages: 'Garde le doigt appuyé 2 secondes pour ouvrir les réglages.',
    monAgenda: 'Mon calendrier',
    quelCalendrier: 'Quel calendrier utilises-tu ?',
    pasSur: 'Pas sûr ? Ouvre l\'appli Calendrier → « Calendriers » : le nom écrit au-dessus du calendrier (iCloud, Gmail, Outlook…) te le dit.',
    autreCalendrier: 'Choisir un autre calendrier',
    collerIci: 'Reviens ici, touche « Coller », puis « Enregistrer »',
    sourcesAgenda: {
      apple: { nom: 'Apple (iCloud)', emoji: '🍏', etapes: ['Sur l\'iPhone ou l\'iPad : appli Calendrier → « Calendriers »', 'Touche ⓘ à côté d\'un calendrier de la rubrique iCloud', 'Active « Calendrier public », puis « Partager le lien… » → Copier', 'Sur ordinateur, c\'est aussi possible : icloud.com/calendar → icône de partage à côté du calendrier → Calendrier public → Copier le lien'] },
      google: { nom: 'Google (Gmail)', emoji: '🟦', etapes: ['Sur un ordinateur, va sur calendar.google.com', 'À gauche, ⋮ à côté du calendrier → « Paramètres et partage »', 'Tout en bas, copie « Adresse secrète au format iCal »'] },
      outlook: { nom: 'Outlook (Hotmail)', emoji: '📧', etapes: ['Sur un ordinateur, va sur outlook.com → Calendrier', '⚙️ Paramètres → Calendrier → « Calendriers partagés »', '« Publier un calendrier » : choisis le calendrier, « Peut afficher tous les détails », puis « Publier »', 'Copie le lien ICS'] },
      autre: { nom: 'Autre', emoji: '📅', etapes: ['Dans les réglages de ton calendrier, cherche « lien ICS », « iCal » ou « publier »', 'Copie ce lien : il commence par https:// ou webcal://'] },
    },
    coller: 'Coller',
    agendaRetirerTout: 'Retirer le calendrier',
    agendaRetirerQuestion: 'Retirer le calendrier ? La famille ne verra plus tes rendez-vous.',
    agendaRetire: 'Calendrier retiré',
    agendaEnregistre: 'Calendrier relié',
    agendaLienInvalide: 'Ce lien ne marche pas : il doit commencer par webcal:// ou https://',
    installation: 'Installation',
    installAide: 'Colle l\'adresse du serveur Google et la clé (voir le guide README).',
    adresseServeur: 'Adresse du serveur (https://script.google.com/…/exec)',
    cle: 'Clé',
    essayer: 'Essayer sans serveur (mode essai)',
    valider: 'Valider',
    erreurServeur: 'Le serveur ne répond pas.',
    statuts: { nouveau: 'En attente', vu: 'Pris en charge', fait: 'Fait', annule: 'Annulé' },
    depuis: 'il y a {n} min',
    depuisH: 'il y a {n} h',
    aLinstant: 'à l\'instant',
    deQuoiBesoin: 'De quoi as-tu besoin ?',
    aAcheter: 'À acheter',
    demandeEnAttente: 'demande en attente',
    demandesEnAttente: 'demandes en attente',
    dontUrgentes: 'dont {n} urgente(s)',
    toutCalme: 'Tout est calme',
    surLaListe: '{n} sur la liste',
    rienSurLaListe: 'Rien pour l\'instant',
    bonjour: 'Bonjour {prenom}',
    toucherPourAjouter: 'Touche une image pour l\'ajouter',
    modifier: 'Modifier',
  },
  en: {
    envoye: 'Sent!',
    envoyeVoix: 'Sent.',
    quelquUnArrive: 'The family has been told',
    annuler: 'Cancel',
    ok: 'OK',
    annule: 'Cancelled',
    enAttente: 'Sent, waiting',
    arrive: '{par} is coming',
    noteePar: '{par} has seen it',
    fait: 'Done',
    courses: 'Shopping',
    maListe: 'My list',
    plusTard: 'For later',
    retour: 'Back',
    ajouteCourses: 'Added to shopping',
    retireCourses: 'Removed from the list',
    ajoutePlusTard: 'Saved for later',
    listeVide: 'The list is empty',
    pasDeReseau: 'No connection: it will be sent as soon as possible.',
    modeEssai: 'Trial mode: nothing is sent to the phones.',
    voix: 'Voice',
    taille: 'Size',
    prendrePhoto: 'Take a photo',
    photoEnvoyee: 'Photo sent',
    messageDe: 'Message from {de}',
    rappel: 'Reminder',
    cEstFait: 'Done',
    quiEstLa: 'Who is where?',
    presences: { maison: 'Around', travail: 'At work', courses: 'Shopping', route: 'On the road', dort: 'Asleep', absent: 'Travelling' },
    titreFamille: 'Family',
    onglets: { demandes: 'Requests', courses: 'Shopping', agenda: 'Calendar', plus: 'More' },
    agendaRelier: 'Link his calendar',
    agendaDe: '{nom}\'s calendar',
    sonCalendrier: 'His calendar',
    quelCalendrierSon: 'Which calendar does he use?',
    pasEncoreRelie: 'Not linked yet. It is done on his iPad: hold the settings button next to the clock for 2 seconds.',
    choisis: 'Tap what we need to buy',
    ongletAccueil: 'Home',
    enVoyageNon: 'I\'m going away',
    enVoyageOui: 'Travelling · tap when back',
    maintenant: 'To do now',
    rienMaintenant: 'Nothing waiting',
    rappelsDuJour: 'Today\'s reminders',
    jArrive: 'I\'m coming',
    cestNote: 'Got it',
    achete: 'Bought',
    ajouter: 'Add',
    ajouterCourses: 'Add to shopping',
    historique: 'History',
    jeSuis: 'I am:',
    tonPrenom: 'Your first name',
    enregistrer: 'Save',
    quiEsTu: 'Who are you?',
    quiEsTuAide: 'Tap your name, then type your 4-digit code.',
    pasDansLaListe: 'I\'m not on the list',
    dejaInscrit: 'Already signed up? Pick your name:',
    choisisPrenom: '— Pick my name —',
    ouNouveau: 'or, if you\'re not on the list:',
    premierCompte: 'Nobody has signed up yet. Create your account: your first name and a 4-digit code.',
    tonCode: 'Your code',
    codePour: 'Code for {prenom}',
    nouveauCompte: 'Create my account',
    choisisCode: 'Choose a 4-digit code',
    confirmeCode: 'Type it a second time',
    codesDifferents: 'The two codes don\'t match. Try again.',
    codeFaux: 'That\'s not the right code.',
    compteBloque: 'Too many tries: wait 15 minutes before trying again.',
    prenomPris: 'This name is already signed up. Pick it from the list.',
    prenomVide: 'Write your first name.',
    compteInconnu: 'This account no longer exists.',
    connexionImpossible: 'Could not sign in. Check the network and try again.',
    retour: 'Back',
    effacer: 'Delete',
    changerCompte: 'Switch account',
    sessionPerdue: 'Sign in again with your code.',
    ancienPrenom: 'You were "{prenom}" on this device: create your code to keep this name.',
    supprimer: 'Delete',
    fermer: 'Close',
    reserve: 'Full water bottles in reserve',
    envoyerMessage: 'Send him a message',
    messagesEnvoyes: 'Messages sent',
    vuParLui: 'Seen',
    pasEncoreVu: 'Not seen yet',
    messageEnvoye: 'Message sent',
    catalogueTitre: 'Pictures and products',
    catalogueAide: 'Tap a picture to change it: name, photo, pictogram, hide…',
    nouvelleImage: 'New picture',
    rappelsTitre: 'Reminders (medicine, appointments…)',
    rappelsAide: 'At the set time, the reminder shows in big on his screen. If nobody answers, the family is told.',
    nouveauRappel: 'New reminder',
    type: 'Type',
    types: { maintenant: 'Need now', courses: 'Shopping', envie: 'For later', message: 'Message for him' },
    rubrique: 'Section',
    emoji: 'Emoji',
    image: 'Picture',
    photo: 'Photo',
    pictogramme: 'Pictogram',
    sansImage: 'Emoji only',
    nomFr: 'Name in French',
    nomEn: 'Name in English',
    urgent: 'Urgent (priority notification)',
    visible: 'Visible',
    masque: 'hidden',
    heure: 'Time',
    jours: 'Days',
    tousLesJours: 'every day',
    nomsJours: { lun: 'M', mar: 'T', mer: 'W', jeu: 'T', ven: 'F', sam: 'S', dim: 'S' },
    rechercher: 'Search',
    rechercheArasaac: 'Word to search (e.g. yoghurt)',
    creditArasaac: 'Pictograms: Sergio Palao, ARASAAC (CC BY-NC-SA), Government of Aragon.',
    nouveautes: 'What\'s new',
    nouveau: 'New',
    tuileAPart: 'own tile',
    nouveautesAide: 'What changed in the app, version by version.',
    quoiDeNeuf: 'What\'s new?',
    voir: 'See',
    imagesAmeliorees: 'Better pictures',
    nouveauxProduits: 'New items',
    avant: 'Before',
    apres: 'After',
    aucunResultat: 'No results',
    photoTropLourde: 'Could not prepare the photo',
    push: 'Notifications on this device',
    pushAide: 'Requests from {nom} arrive straight in this app. Tapping the notification opens the app.',
    pushActiver: 'Turn on notifications',
    pushActif: '✅ Notifications on for this device',
    pushTester: 'Send a test',
    pushCouper: 'Turn off',
    pushEnCours: 'Turning on…',
    pushInstaller: 'To get notifications, first add the app to your Home Screen: in Safari, tap Share ⬆️ then "Add to Home Screen", and open the app from the icon.',
    pushImpossible: 'This device can\'t receive notifications from the app (iPhone: iOS 16.4 or later).',
    pushRefuse: 'Notifications are blocked. Go to Settings → Notifications → Famille and allow them.',
    pushErreur: 'Could not turn on. Check the network and try again.',
    pushServeur: 'The server isn\'t linked to Firebase yet: notifications will start as soon as it is.',
    pushInscrits: 'Signed up: {liste}',
    copier: 'Copy',
    copie: 'Copied!',
    reglages: 'Settings',
    liens: 'Links to share',
    lienLui: 'Link for his tablet / phone',
    lienFamille: 'Link for the family',
    partager: 'Share',
    qrLui: 'QR code for him',
    qrFamille: 'QR code for the family',
    qrAide: 'Open the iPhone or iPad camera, point it at this code, then tap the link that appears. The app opens already connected.',
    qrEnsuite: 'Then, on iPhone (Safari): Share ⬆️ → Add to Home Screen. On Android (Chrome): the 3 dots → Add to Home screen.',
    qrAttention: 'This code gives access to the app: only show it to family.',
    qrAffiche: 'A4 poster to print',
    aujourdhui: 'Today',
    demain: 'Tomorrow',
    toute: 'All day',
    agenda: 'Calendar',
    agendaSemaine: 'Next 8 days',
    agendaVide: 'Nothing planned this week.',
    agendaAide: 'On iPhone: Calendar → Calendars → ⓘ next to the calendar → "Public Calendar" → Share Link. Paste the link here: the appointments show on his screen and here.',
    agendaLien: 'Calendar link (webcal://…)',
    agendaChanger: 'Change calendar',
    agendaRetirer: 'Stop showing',
    agendaRelie: 'Calendar linked · {n} appointments',
    reglagesTitre: 'Settings',
    maintenirReglages: 'Hold your finger for 2 seconds to open the settings.',
    monAgenda: 'My calendar',
    quelCalendrier: 'Which calendar do you use?',
    pasSur: 'Not sure? Open the Calendar app → "Calendars": the name above the calendar (iCloud, Gmail, Outlook…) tells you.',
    autreCalendrier: 'Choose another calendar',
    collerIci: 'Come back here, tap "Paste", then "Save"',
    sourcesAgenda: {
      apple: { nom: 'Apple (iCloud)', emoji: '🍏', etapes: ['On the iPhone or iPad: Calendar app → "Calendars"', 'Tap ⓘ next to a calendar in the iCloud section', 'Turn on "Public Calendar", then "Share Link…" → Copy', 'On a computer you can also use icloud.com/calendar → share icon next to the calendar → Public Calendar → Copy Link'] },
      google: { nom: 'Google (Gmail)', emoji: '🟦', etapes: ['On a computer, go to calendar.google.com', 'On the left, ⋮ next to the calendar → "Settings and sharing"', 'At the bottom, copy "Secret address in iCal format"'] },
      outlook: { nom: 'Outlook (Hotmail)', emoji: '📧', etapes: ['On a computer, go to outlook.com → Calendar', '⚙️ Settings → Calendar → "Shared calendars"', '"Publish a calendar": choose the calendar, "Can view all details", then "Publish"', 'Copy the ICS link'] },
      autre: { nom: 'Other', emoji: '📅', etapes: ['In your calendar settings, look for "ICS link", "iCal" or "publish"', 'Copy that link: it starts with https:// or webcal://'] },
    },
    coller: 'Paste',
    agendaRetirerTout: 'Remove calendar',
    agendaRetirerQuestion: 'Remove the calendar? The family will no longer see your appointments.',
    agendaRetire: 'Calendar removed',
    agendaEnregistre: 'Calendar linked',
    agendaLienInvalide: 'This link does not work: it must start with webcal:// or https://',
    installation: 'Setup',
    installAide: 'Paste the Google server address and the key (see the README guide).',
    adresseServeur: 'Server address (https://script.google.com/…/exec)',
    cle: 'Key',
    essayer: 'Try without a server (trial mode)',
    valider: 'Confirm',
    erreurServeur: 'The server is not answering.',
    statuts: { nouveau: 'Waiting', vu: 'Seen', fait: 'Done', annule: 'Cancelled' },
    depuis: '{n} min ago',
    depuisH: '{n} h ago',
    aLinstant: 'just now',
    deQuoiBesoin: 'What do you need?',
    aAcheter: 'To buy',
    demandeEnAttente: 'request waiting',
    demandesEnAttente: 'requests waiting',
    dontUrgentes: '{n} urgent',
    toutCalme: 'All quiet',
    surLaListe: '{n} on the list',
    rienSurLaListe: 'Nothing yet',
    bonjour: 'Hello {prenom}',
    toucherPourAjouter: 'Tap a picture to add it',
    modifier: 'Edit',
  },
};

const EMOJIS_PRESENCE = { maison: '🏠', travail: '💼', courses: '🛒', route: '🚗', dort: '😴', absent: '✈️' };

// Icônes au trait pour les boutons et les titres (les emojis restent pour les produits eux-mêmes).
const ICONES = {
  retour: '<path d="m15 18-6-6 6-6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  fleche: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  fermer: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  moins: '<path d="M5 12h14"/>',
  voix: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  muet: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
  taille: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  calendrier: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  cloche: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  panier: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>',
  message: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8z"/>',
  reglages: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M1 14h6"/><path d="M9 8h6"/><path d="M17 16h6"/>',
  liste: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  photo: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  crayon: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  partager: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M21 14v.01"/><path d="M14 21h.01"/><path d="M17.5 21H21v-3.5"/>',
  copier: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  chercher: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>',
  corbeille: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  horloge: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  maison: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  etoile: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  annuler: '<path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  goutte: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  lien: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  telephone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  personne: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  envoyer: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
};
function icone(nom, classe) {
  return `<svg class="ic${classe ? ' ' + classe : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nom] || ''}</svg>`;
}
const initiale = (prenom) => (String(prenom || '?').trim().charAt(0) || '?').toUpperCase();

const App = (() => {
  const CLE_CONFIG = 'maison.config';
  const CLE_FILE = 'maison.file';

  function lireLocal(cle, defaut) {
    try { const v = localStorage.getItem(cle); return v == null ? defaut : JSON.parse(v); } catch (e) { return defaut; }
  }
  function ecrireLocal(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); return true; } catch (e) { return false; }
  }

  // ---- Langue (choisie par appareil) ----
  let langue = 'fr';
  function initLangue(defaut) { langue = lireLocal('maison.langue', defaut); document.documentElement.lang = langue; }
  function changerLangue(l) { langue = l; ecrireLocal('maison.langue', l); document.documentElement.lang = l; }
  function t(cle, vars) {
    let s = (TEXTES[langue] && TEXTES[langue][cle]) || TEXTES.fr[cle] || cle;
    if (vars && typeof s === 'string') for (const k in vars) s = s.replace('{' + k + '}', vars[k]);
    return s;
  }
  const libelle = (item) => (item && (item[langue] || item.fr || item.en)) || '';
  const nomCategorie = (cat) => (CATEGORIES[cat] && CATEGORIES[cat][langue]) || cat;

  // ---- Configuration (adresse du serveur + clé) ----
  // Le lien partagé contient ?s=<adresse>&k=<clé>. On le garde aussi dans l'appareil.
  // On ne l'enlève pas de l'adresse : sur iPhone/iPad, l'icône « écran d'accueil » reprend l'adresse telle quelle.
  function lireConfig() {
    const q = new URLSearchParams(location.search);
    const s = q.get('s'), k = q.get('k');
    if (s) { const cfg = { s, k: k || '' }; ecrireLocal(CLE_CONFIG, cfg); return cfg; }
    return lireLocal(CLE_CONFIG, null);
  }
  function enregistrerConfig(cfg) { ecrireLocal(CLE_CONFIG, cfg); }
  const estDemo = (cfg) => !!cfg && cfg.s === 'demo';

  function lienPartage(page, cfg) {
    const base = location.href.replace(/[^/]*([?#].*)?$/, '');
    return base + page + '?s=' + encodeURIComponent(cfg.s) + '&k=' + encodeURIComponent(cfg.k || '');
  }

  // ---- Échanges avec le serveur ----
  let config = null;
  let etat = { nom: '', catalogue: [], demandes: [], messages: [], rappels: [], famille: [], stock: 0, agenda: [], agendaLien: false, abonnes: [], push: false, comptes: [] };
  const ecouteurs = [];

  // ---- Session (écran famille seulement) : prénom + jeton secret donné par le serveur après le code ----
  // Son écran n'en envoie jamais, même si l'écran famille est ouvert sur le même appareil.
  const CLE_SESSION = 'maison.session';
  let avecSession = false;
  let surSessionPerdue = null;
  const session = () => (avecSession && lireLocal(CLE_SESSION, null)) || null;
  function utiliserSession(quandPerdue) { avecSession = true; surSessionPerdue = quandPerdue; }
  function ouvrirSession(s) { ecrireLocal(CLE_SESSION, s); }
  function fermerSession() { ecrireLocal(CLE_SESSION, null); }

  async function appel(corps) {
    const s = session();
    if (s && corps.session === undefined) corps = Object.assign({ session: s.jeton }, corps);
    if (estDemo(config)) return Demo.traiter(corps);
    // Corps en texte brut : pas de « preflight » CORS, Google Apps Script l'accepte tel quel.
    const r = await fetch(config.s, { method: 'POST', body: JSON.stringify(Object.assign({ k: config.k }, corps)), redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.erreur || 'erreur');
    return j;
  }

  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fileAttente = () => lireLocal(CLE_FILE, []);
  const maintenantIso = () => new Date().toISOString();

  // Applique une action sur l'état local tout de suite (l'écran réagit sans attendre le réseau).
  function appliquerLocal(a) {
    const base = { statut: 'nouveau', par: '', maj: a.date, date: a.date, de: a.de || '' };
    if (a.action === 'demande') {
      const item = etat.catalogue.find(i => i.id === a.element);
      if (!item || etat.demandes.some(d => d.id === a.id)) return;
      if (item.type !== 'maintenant' && etat.demandes.some(d => d.element === item.id && (d.statut === 'nouveau' || d.statut === 'vu'))) return;
      etat.demandes.unshift(Object.assign({}, base, { id: a.id, type: item.type, element: item.id, emoji: item.emoji, image: item.image, fr: item.fr, en: item.en, urgent: !!item.urgent }));
    } else if (a.action === 'photoLibre') {
      if (etat.demandes.some(d => d.id === a.id)) return;
      etat.demandes.unshift(Object.assign({}, base, { id: a.id, type: 'envie', element: 'photo', emoji: '📷', image: a.data, fr: 'Photo', en: 'Photo' }));
    } else if (a.action === 'statut') {
      const d = etat.demandes.find(x => x.id === a.id);
      if (d) { d.statut = a.statut; d.par = a.par || d.par; d.maj = a.date; }
    } else if (a.action === 'message') {
      const item = etat.catalogue.find(i => i.id === a.element);
      if (item && !etat.messages.some(m => m.id === a.id)) etat.messages.unshift({ id: a.id, date: a.date, de: a.de, emoji: item.emoji, image: item.image, fr: item.fr, en: item.en, lu: false });
    } else if (a.action === 'lu') {
      const m = etat.messages.find(x => x.id === a.id);
      if (m) m.lu = true;
    } else if (a.action === 'presence') {
      const f = etat.famille.find(x => x.prenom.toLowerCase() === a.prenom.toLowerCase());
      if (f) { f.statut = a.statut; f.maj = a.date; } else etat.famille.push({ prenom: a.prenom, statut: a.statut, maj: a.date });
    } else if (a.action === 'agenda') {
      etat.agendaLien = !!a.lien;
      if (!a.lien) etat.agenda = [];
    } else if (a.action === 'stock') {
      etat.stock = Math.max(0, a.valeur !== undefined ? a.valeur : etat.stock + (a.delta || 0));
    } else if (a.action === 'catalogue') {
      const i = etat.catalogue.findIndex(x => x.id === a.item.id);
      if (i >= 0) etat.catalogue[i] = Object.assign({}, etat.catalogue[i], a.item); else if (a.item.id) etat.catalogue.push(a.item);
    } else if (a.action === 'rappel') {
      const i = etat.rappels.findIndex(x => x.id === a.item.id);
      if (i >= 0) etat.rappels[i] = Object.assign({}, etat.rappels[i], a.item); else etat.rappels.push(a.item);
    } else if (a.action === 'supprimerRappel') {
      etat.rappels = etat.rappels.filter(r => r.id !== a.id);
    }
  }

  // Toute écriture passe par une file d'attente gardée dans l'appareil : rien ne se perd sans réseau.
  function agir(action) {
    action.id = action.id || nouvelId();
    action.date = maintenantIso();
    const s = session();
    action.session = s ? s.jeton : ''; // fixé à l'envoi dans la file : une demande de son écran reste la sienne
    appliquerLocal(action);
    notifier();
    const file = fileAttente();
    file.push(action);
    if (!ecrireLocal(CLE_FILE, file)) { file.pop(); ecrireLocal(CLE_FILE, file); }
    viderFile();
    return action.id;
  }

  let envoiEnCours = null;
  let ecritures = 0; // sert à ignorer une lecture partie avant une écriture (elle serait déjà périmée)
  function viderFile() {
    if (!envoiEnCours) envoiEnCours = (async () => {
      let file = fileAttente();
      while (file.length) {
        let j;
        try { j = await appel(file[0]); }
        catch (e) {
          if (/session/.test(e.message)) sessionPerdue();
          if (/cle|action|type|heure|photo|agenda|session/.test(e.message)) { ecrireLocal(CLE_FILE, fileAttente().slice(1)); file = fileAttente(); continue; } // refusée : on l'oublie
          notifier(t('pasDeReseau'));
          return false;
        }
        file = fileAttente().slice(1);
        ecrireLocal(CLE_FILE, file);
        ecritures++;
        if (!file.length) recevoir(j);
      }
      return true;
    })().finally(() => { envoiEnCours = null; });
    return envoiEnCours;
  }

  function recevoir(j) {
    etat = {
      nom: j.nom || '', stock: j.stock || 0, agenda: j.agenda || [], agendaLien: !!j.agendaLien,
      catalogue: j.catalogue || [], demandes: j.demandes || [], messages: j.messages || [], rappels: j.rappels || [], famille: j.famille || [],
      abonnes: j.abonnes || [], push: !!j.push, comptes: j.comptes || [],
    };
    fileAttente().forEach(appliquerLocal);
    notifier();
  }

  // Session refusée par le serveur (supprimée dans le Sheet, ou fermée ailleurs) : on oublie le compte sur cet appareil.
  function sessionPerdue() {
    if (!session()) return;
    fermerSession();
    if (surSessionPerdue) surSessionPerdue();
  }

  async function rafraichir() {
    await viderFile();
    try {
      const avant = ecritures;
      let j = await appel({ action: 'etat' });
      if (!(j.catalogue || []).length) {
        // Premier démarrage : on remplit le catalogue du Google Sheet avec celui par défaut.
        j = await appel({ action: 'initCatalogue', items: CATALOGUE_DEFAUT });
      }
      if ((j.catalogueVersion || 0) < CATALOGUE_VERSION) {
        // Nouveaux produits ou groupes dans l'appli : on complète le Sheet une fois (le serveur ne refait rien ensuite).
        // Dans son propre try : si ça échoue, on garde l'état déjà reçu (on réessaiera au prochain rafraîchissement).
        try {
          j = await appel({ action: 'completerCatalogue', version: CATALOGUE_VERSION, items: CATALOGUE_DEFAUT, remplaces: CATALOGUE_REMPLACES, corrections: CATALOGUE_CORRECTIONS, session: '' });
        } catch (e) { console.warn('completerCatalogue', e); }
      }
      if (avant === ecritures) recevoir(j);
    } catch (e) {
      if (/session/.test(e.message)) return sessionPerdue();
      if (!etat.catalogue.length) etat.catalogue = CATALOGUE_DEFAUT.slice();
      notifier(t('erreurServeur'));
    }
  }

  function notifier(message) { ecouteurs.forEach(f => f(etat, message)); }
  function surChangement(f) { ecouteurs.push(f); }

  function demarrer(cfg, intervalleSecondes) {
    config = cfg;
    rafraichir();
    setInterval(() => { if (!document.hidden) rafraichir(); }, intervalleSecondes * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) rafraichir(); });
    window.addEventListener('online', rafraichir);
  }

  // ---- Images : emoji, pictogramme (adresse https) ou photo rangée dans le Sheet (p_…) ----
  const photos = {};
  const photosEnCours = new Set();
  function srcImage(image) {
    if (!image) return '';
    if (/^(https:|data:image\/)/.test(image)) return image;
    if (/^images\/[a-z0-9-]+\.(jpg|png|webp)$/.test(image)) return image; // photos de produits rangées avec l'appli
    if (!/^p_[a-z0-9]+$/.test(image)) return '';
    if (photos[image]) return photos[image];
    const locale = lireLocal('maison.photo.' + image, null);
    if (locale) { photos[image] = locale; return locale; }
    if (config && !photosEnCours.has(image)) {
      photosEnCours.add(image);
      appel({ action: 'lirePhoto', id: image })
        .then(j => { photos[image] = j.data; ecrireLocal('maison.photo.' + image, j.data); notifier(); })
        .catch(() => {})
        .finally(() => setTimeout(() => photosEnCours.delete(image), 60000));
    }
    return '';
  }
  function visuel(item) {
    const src = srcImage(item && item.image);
    const emoji = `<span class="emoji"${src ? ' hidden' : ''}>${echapper(item && item.emoji)}</span>`;
    return src ? `<img class="visuel" src="${echapper(src)}" alt="" onerror="this.hidden=true;this.nextElementSibling.hidden=false">${emoji}` : emoji;
  }

  // Réduit une photo (carré de 320 px, JPEG) pour qu'elle tienne dans une case du Google Sheet.
  function preparerPhoto(fichier) {
    return new Promise((ok, ko) => {
      const img = new Image();
      const url = URL.createObjectURL(fichier);
      img.onload = () => {
        const cote = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        let taille = 320, qualite = 0.8, data = '';
        while (taille >= 160) {
          canvas.width = canvas.height = taille;
          canvas.getContext('2d').drawImage(img, (img.naturalWidth - cote) / 2, (img.naturalHeight - cote) / 2, cote, cote, 0, 0, taille, taille);
          data = canvas.toDataURL('image/jpeg', qualite);
          if (data.length < 45000) break;
          if (qualite > 0.5) qualite -= 0.15; else taille -= 60;
        }
        URL.revokeObjectURL(url);
        data.length < 45000 ? ok(data) : ko(new Error('trop lourde'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); ko(new Error('image')); };
      img.src = url;
    });
  }
  async function envoyerPhoto(fichier) {
    const data = await preparerPhoto(fichier);
    const j = await appel({ action: 'photo', data });
    photos[j.photoId] = data;
    ecrireLocal('maison.photo.' + j.photoId, data);
    recevoir(j);
    return j.photoId;
  }

  // ---- Voix (l'appli parle, lui n'a pas besoin de parler) ----
  function parler(texte) {
    if (!lireLocal('maison.voix', true) || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texte);
      u.lang = langue === 'en' ? 'en-GB' : 'fr-FR';
      const voix = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith(u.lang));
      if (voix) u.voice = voix;
      u.rate = 0.9;
      speechSynthesis.speak(u);
    } catch (e) { /* pas de voix sur cet appareil */ }
  }
  const voixActive = () => lireLocal('maison.voix', true);
  const basculerVoix = () => ecrireLocal('maison.voix', !voixActive());

  // ---- Petit message en bas de l'écran ----
  let minuterieToast = null;
  function toast(texte) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.innerHTML = icone('check') + '<span></span>';
    el.lastChild.textContent = texte;
    el.hidden = false;
    clearTimeout(minuterieToast);
    minuterieToast = setTimeout(() => { el.hidden = true; }, 4000);
  }

  function depuis(iso) {
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return t('aLinstant');
    if (min < 60) return t('depuis', { n: min });
    return t('depuisH', { n: Math.round(min / 60) });
  }

  // ---- Agenda : jour (« Aujourd'hui », « Demain », « Jeudi 24 »), heure, et un dessin deviné d'après le titre ----
  const cleJour = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(d);
  function jourRdv(iso) {
    const j = cleJour(new Date(iso));
    if (j === cleJour(new Date())) return t('aujourdhui');
    if (j === cleJour(new Date(Date.now() + 86400000))) return t('demain');
    const s = new Intl.DateTimeFormat(langue === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const heureRdv = (r) => r.journee ? t('toute')
    : new Intl.DateTimeFormat(langue === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(r.debut));
  // Un rendez-vous sur plusieurs jours (ou commencé hier) compte pour chaque jour qu'il touche, à partir d'aujourd'hui.
  function joursRdv(agenda) {
    const jours = {};
    const aujourdhui = cleJour(new Date());
    agenda.forEach(r => {
      const dernier = cleJour(new Date(new Date(r.fin).getTime() - 1));
      let ms = new Date(r.debut).getTime();
      for (let n = 0, j = cleJour(new Date(ms)); j <= dernier && n < 10; n++, ms += 86400000, j = cleJour(new Date(ms))) {
        if (j >= aujourdhui && !(jours[j] || []).includes(r)) (jours[j] = jours[j] || []).push(r);
      }
    });
    return Object.keys(jours).sort().map(j => ({ cle: j, rdv: jours[j], titre: jourRdv(j + 'T12:00:00') }));
  }
  const EMOJIS_RDV = [
    [/m[ée]decin|docteur|doctor|\bdr\b|gp\b|consult/i, '🩺'], [/kin[ée]|physio|r[ée][ée]duc/i, '💪'], [/dentist/i, '🦷'],
    [/h[ôo]pital|hospital|clinique|clinic|irm|mri|scanner|radio|prise de sang|blood/i, '🏥'], [/infirmi|nurse/i, '💉'],
    [/orthophon|speech/i, '🗣️'], [/pharmac/i, '💊'], [/ophtalm|optic|lunettes|eye/i, '👓'], [/coiff|hair/i, '💇'],
    [/anniv|birthday/i, '🎂'], [/no[ëe]l|christmas/i, '🎄'], [/repas|d[îi]ner|d[ée]jeuner|lunch|dinner|restaurant/i, '🍽️'],
    [/visite|visit|vient|coming/i, '👋'], [/promenade|walk|balade/i, '🚶'], [/courses|shopping/i, '🛒'], [/taxi|ambulance|transport/i, '🚕'],
  ];
  const emojiRdv = (titre) => (EMOJIS_RDV.find(([re]) => re.test(titre)) || [null, '📅'])[1];

  function echapper(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  }

  function enregistrerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  return {
    initLangue, changerLangue, langue: () => langue, t, libelle, nomCategorie,
    lireConfig, enregistrerConfig, estDemo, lienPartage, config: () => config,
    demarrer, rafraichir, agir, appel, recevoir, surChangement, etat: () => etat, nouvelId,
    session, utiliserSession, ouvrirSession, fermerSession,
    srcImage, visuel, preparerPhoto, envoyerPhoto,
    parler, voixActive, basculerVoix, toast, depuis, echapper, jourRdv, heureRdv, joursRdv, emojiRdv, lireLocal, ecrireLocal, enregistrerServiceWorker,
  };
})();

// Mode essai : le vrai code du serveur (serveur/Code.gs) tourne dans l'appareil, avec un faux Google Sheet
// gardé dans le navigateur. Les deux écrans ouverts sur le même appareil se voient, pratique pour tester.
const Demo = (() => {
  let code = null;
  let chaine = Promise.resolve();
  // Un appel à la fois, comme le verrou du vrai serveur.
  function traiter(corps) {
    const resultat = chaine.then(() => traiterUn(corps));
    chaine = resultat.catch(() => {});
    return resultat;
  }
  async function traiterUn(corps) {
    if (!code) code = await (await fetch('serveur/Code.gs')).text();
    let memoire = App.lireLocal('maison.demo', null);
    const gas = creerGAS({ charger: () => memoire, sauver: () => {} });
    memoire = gas.etat;
    if (!memoire.props.CLE) {
      gas.executer(code).installer();
      // Un faux compte « Essai » (code 0000) avec un appareil inscrit : ses notifications s'affichent en bas de l'écran.
      memoire.props.FCM_COMPTE_SERVICE = JSON.stringify({ project_id: 'demo', client_email: 'demo@demo', private_key: 'demo' });
      const envoi = (c) => JSON.parse(gas.executer(code).doPost({ postData: { contents: JSON.stringify(Object.assign({ k: memoire.props.CLE }, c)) } }).getContent());
      const s = envoi({ action: 'creerCompte', prenom: 'Essai', code: '0000', appareil: 'Démo' }).session;
      envoi({ action: 'abonner', session: s, jeton: 'demo-' + 'x'.repeat(30), appareil: 'Démo' });
    }
    if (corps.action === 'etat') gas.executer(code).tacheReguliere();
    const sortie = gas.executer(code).doPost({ postData: { contents: JSON.stringify(Object.assign({}, corps, { k: memoire.props.CLE })) } });
    App.ecrireLocal('maison.demo', memoire);
    gas.notifications.forEach(n => App.toast(n.title + ' — ' + n.message));
    const j = JSON.parse(sortie.getContent());
    if (!j.ok) throw new Error(j.erreur || 'erreur');
    return j;
  }
  return { traiter };
})();
