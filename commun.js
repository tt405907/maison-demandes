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
    dansLaListe: 'Dans la liste',
    listeVide: 'La liste est vide',
    pasDeReseau: 'Pas de réseau : ce sera envoyé dès que possible.',
    modeEssai: 'Mode essai : rien n\'est envoyé à la famille.',
    voix: 'Voix',
    langue: 'Langue',
    // Famille
    titreFamille: 'Famille',
    maintenant: 'À faire maintenant',
    rienMaintenant: 'Aucune demande en cours 👍',
    jArrive: 'J\'arrive',
    cestNote: 'C\'est noté',
    achete: 'Acheté',
    historique: 'Historique',
    jeSuis: 'Je suis :',
    tonPrenom: 'Ton prénom',
    enregistrer: 'Enregistrer',
    alertes: 'Recevoir les alertes sur l\'iPhone',
    alertesAide: 'Installe l\'appli gratuite « ntfy » (App Store), touche +, et abonne-toi à ce canal :',
    copier: 'Copier',
    copie: 'Copié !',
    reglages: 'Réglages',
    liens: 'Liens à partager',
    lienLui: 'Lien pour sa tablette / son téléphone',
    lienFamille: 'Lien pour la famille',
    partager: 'Partager',
    installation: 'Installation',
    installAide: 'Colle l\'adresse du serveur Google et la clé (voir le guide README).',
    adresseServeur: 'Adresse du serveur (https://script.google.com/…/exec)',
    cle: 'Clé',
    essayer: 'Essayer sans serveur (mode essai)',
    valider: 'Valider',
    erreurServeur: 'Le serveur ne répond pas.',
    il: 'Il',
    statuts: { nouveau: 'En attente', vu: 'Pris en charge', fait: 'Fait', annule: 'Annulé' },
    depuis: 'il y a {n} min',
    depuisH: 'il y a {n} h',
    aLinstant: 'à l\'instant',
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
    dansLaListe: 'On the list',
    listeVide: 'The list is empty',
    pasDeReseau: 'No connection: it will be sent as soon as possible.',
    modeEssai: 'Trial mode: nothing is sent to the family.',
    voix: 'Voice',
    langue: 'Language',
    titreFamille: 'Family',
    maintenant: 'To do now',
    rienMaintenant: 'Nothing waiting 👍',
    jArrive: 'I\'m coming',
    cestNote: 'Got it',
    achete: 'Bought',
    historique: 'History',
    jeSuis: 'I am:',
    tonPrenom: 'Your first name',
    enregistrer: 'Save',
    alertes: 'Get alerts on your iPhone',
    alertesAide: 'Install the free "ntfy" app (App Store), tap +, and subscribe to this topic:',
    copier: 'Copy',
    copie: 'Copied!',
    reglages: 'Settings',
    liens: 'Links to share',
    lienLui: 'Link for his tablet / phone',
    lienFamille: 'Link for the family',
    partager: 'Share',
    installation: 'Setup',
    installAide: 'Paste the Google server address and the key (see the README guide).',
    adresseServeur: 'Server address (https://script.google.com/…/exec)',
    cle: 'Key',
    essayer: 'Try without a server (trial mode)',
    valider: 'Confirm',
    erreurServeur: 'The server is not answering.',
    il: 'He',
    statuts: { nouveau: 'Waiting', vu: 'Seen', fait: 'Done', annule: 'Cancelled' },
    depuis: '{n} min ago',
    depuisH: '{n} h ago',
    aLinstant: 'just now',
  },
};

const App = (() => {
  const CLE_CONFIG = 'maison.config';
  const CLE_FILE = 'maison.file';
  const CLE_DEMO = 'maison.demo';

  function lireLocal(cle, defaut) {
    try { const v = localStorage.getItem(cle); return v == null ? defaut : JSON.parse(v); } catch (e) { return defaut; }
  }
  function ecrireLocal(cle, valeur) {
    try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch (e) { /* stockage indisponible */ }
  }

  // ---- Langue (choisie par appareil) ----
  let langue = 'fr';
  function initLangue(defaut) { langue = lireLocal('maison.langue', defaut); }
  function changerLangue(l) { langue = l; ecrireLocal('maison.langue', l); }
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
  const estDemo = (cfg) => cfg && cfg.s === 'demo';

  function lienPartage(page, cfg) {
    const base = location.href.replace(/[^/]*([?#].*)?$/, '');
    return base + page + '?s=' + encodeURIComponent(cfg.s) + '&k=' + encodeURIComponent(cfg.k || '');
  }

  // ---- Échanges avec le serveur ----
  let config = null;
  let etat = { nom: '', catalogue: [], demandes: [], topic: '' };
  let ecouteurs = [];

  async function appel(corps) {
    if (estDemo(config)) return Demo.traiter(corps);
    // Corps en texte brut : pas de « preflight » CORS, Google Apps Script l'accepte tel quel.
    const r = await fetch(config.s, { method: 'POST', body: JSON.stringify(Object.assign({ k: config.k }, corps)), redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.erreur || 'erreur');
    return j;
  }

  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fileAttente = () => lireLocal(CLE_FILE, []);

  // Applique une action sur l'état local tout de suite (l'écran réagit sans attendre le réseau).
  function appliquerLocal(a) {
    if (a.action === 'demande') {
      if (etat.demandes.some(d => d.id === a.id)) return;
      const item = etat.catalogue.find(i => i.id === a.element) || {};
      etat.demandes.unshift({ id: a.id, date: a.date, type: item.type, element: a.element, emoji: item.emoji, fr: item.fr, en: item.en,
        urgent: !!item.urgent, statut: 'nouveau', par: '', maj: a.date, enAttenteReseau: true });
    } else if (a.action === 'statut') {
      const d = etat.demandes.find(x => x.id === a.id);
      if (d) { d.statut = a.statut; d.par = a.par || d.par; d.maj = a.date; }
    }
  }

  async function agir(action) {
    action.id = action.id || nouvelId();
    action.date = new Date().toISOString();
    appliquerLocal(action);
    notifier();
    const file = fileAttente();
    file.push(action);
    ecrireLocal(CLE_FILE, file);
    return viderFile();
  }

  let envoiEnCours = false;
  async function viderFile() {
    if (envoiEnCours) return true;
    envoiEnCours = true;
    try {
      let file = fileAttente();
      while (file.length) {
        try { await appel(file[0]); }
        catch (e) { notifier(t('pasDeReseau')); return false; }
        file = fileAttente().slice(1);
        ecrireLocal(CLE_FILE, file);
      }
      return true;
    } finally { envoiEnCours = false; }
  }

  async function rafraichir() {
    await viderFile();
    try {
      const j = await appel({ action: 'etat' });
      etat = { nom: j.nom || '', catalogue: j.catalogue || [], demandes: j.demandes || [], topic: j.topic || '' };
      if (!etat.catalogue.length) {
        // Premier démarrage : on remplit le catalogue du Google Sheet avec celui par défaut.
        await appel({ action: 'initCatalogue', items: CATALOGUE_DEFAUT });
        etat.catalogue = CATALOGUE_DEFAUT.slice();
      }
      fileAttente().forEach(appliquerLocal);
      notifier();
    } catch (e) {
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

  function depuis(iso) {
    const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return t('aLinstant');
    if (min < 60) return t('depuis', { n: min });
    return t('depuisH', { n: Math.round(min / 60) });
  }

  function echapper(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  }

  function enregistrerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  return {
    initLangue, changerLangue, langue: () => langue, t, libelle, nomCategorie,
    lireConfig, enregistrerConfig, estDemo, lienPartage,
    demarrer, rafraichir, agir, surChangement, etat: () => etat,
    parler, voixActive, basculerVoix, depuis, echapper, lireLocal, ecrireLocal, enregistrerServiceWorker,
  };
})();

// Faux serveur pour le mode essai : tout reste dans l'appareil (les deux écrans ouverts sur le même
// appareil se voient quand même, pratique pour tester).
const Demo = (() => {
  const lire = () => App.lireLocal('maison.demo', { catalogue: [], demandes: [] });
  const ecrire = (b) => App.ecrireLocal('maison.demo', b);
  function traiter(p) {
    const b = lire();
    if (p.action === 'initCatalogue') { if (!b.catalogue.length) b.catalogue = p.items; }
    if (p.action === 'demande' && !b.demandes.some(d => d.id === p.id)) {
      const item = b.catalogue.find(i => i.id === p.element) || {};
      b.demandes.unshift({ id: p.id, date: p.date, type: item.type, element: p.element, emoji: item.emoji, fr: item.fr, en: item.en,
        urgent: !!item.urgent, statut: 'nouveau', par: '', maj: p.date });
    }
    if (p.action === 'statut') {
      const d = b.demandes.find(x => x.id === p.id);
      if (d) { d.statut = p.statut; d.par = p.par || d.par; d.maj = p.date; }
    }
    b.demandes = b.demandes.slice(0, 200);
    ecrire(b);
    return { ok: true, nom: '', catalogue: b.catalogue, demandes: b.demandes, topic: 'mode-essai' };
  }
  return { traiter };
})();
