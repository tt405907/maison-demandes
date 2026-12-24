// Notifications de l'appli famille par Firebase (Web Push). Sur iPhone : iOS 16.4+ et appli ajoutée à l'écran d'accueil.
// La configuration Firebase et la clé Web Push ne sont pas secrètes. La clé secrète reste dans Apps Script (FCM_COMPTE_SERVICE).
const Push = (() => {
  const FIREBASE = {
    apiKey: 'AIzaSyAk2qvvBINElLJoUZa5mb90Xd5RECX9cmk',
    authDomain: 'rikki-app-65592.firebaseapp.com',
    projectId: 'rikki-app-65592',
    storageBucket: 'rikki-app-65592.firebasestorage.app',
    messagingSenderId: '950910938984',
    appId: '1:950910938984:web:1e50c8ff92bdcffa52f0dd',
  };
  const CLE_WEB_PUSH = 'BKqqL1JggLDFl9T17kWBkomKV9REdSXyZgA9TJBV1SxuaYnLJhwM2A3MmAHK14ofBUwu97oILPyff4C5Vgl2Tt8';
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  const CLE_JETON = 'maison.push';

  const estIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installee = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const possible = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window && location.protocol === 'https:';

  // 'actif' | 'inactif' | 'refuse' | 'installer' (iPhone : d'abord l'écran d'accueil) | 'impossible'
  function etat() {
    if (!possible()) return estIos && !installee() ? 'installer' : 'impossible';
    if (Notification.permission === 'denied') return 'refuse';
    return Notification.permission === 'granted' && App.lireLocal(CLE_JETON, null) ? 'actif' : 'inactif';
  }

  function appareil() {
    const ua = navigator.userAgent;
    if (/iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/Android/.test(ua)) return 'Android';
    return /Mac/.test(ua) ? 'Mac' : 'Ordinateur';
  }

  function script(src) {
    return new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    });
  }
  let messaging = null;
  async function charger() {
    if (messaging) return messaging;
    if (!window.firebase) { await script(SDK + 'firebase-app-compat.js'); await script(SDK + 'firebase-messaging-compat.js'); }
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE);
    messaging = firebase.messaging();
    return messaging;
  }
  async function jeton() {
    const m = await charger();
    return m.getToken({ vapidKey: CLE_WEB_PUSH, serviceWorkerRegistration: await navigator.serviceWorker.ready });
  }

  async function inscrire(prenom, essai) {
    const j = await jeton();
    if (!j) throw new Error('jeton');
    App.recevoir(await App.appel({ action: 'abonner', jeton: j, prenom, appareil: appareil(), essai: !!essai }));
    App.ecrireLocal(CLE_JETON, { jeton: j, prenom, jour: new Date().toDateString() });
  }

  // Appelé depuis le bouton : iOS n'accepte la demande d'autorisation que juste après un toucher.
  async function activer(prenom) {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
    await inscrire(prenom, true);
    return true;
  }

  async function tester(prenom) { await inscrire(prenom, true); }

  async function desactiver() {
    const garde = App.lireLocal(CLE_JETON, null);
    App.ecrireLocal(CLE_JETON, null);
    try { await (await charger()).deleteToken(); } catch (err) { /* déjà supprimé */ }
    if (garde) App.recevoir(await App.appel({ action: 'desabonner', jeton: garde.jeton }));
  }

  // Une fois par jour, ou après une connexion (force) : le jeton peut changer, et l'appareil peut changer de personne.
  function entretenir(prenom, force) {
    const garde = App.lireLocal(CLE_JETON, null);
    if (etat() !== 'actif' || !garde) return;
    if (!force && garde.jour === new Date().toDateString() && garde.prenom === prenom) return;
    inscrire(prenom, false).catch(() => {});
  }

  return { etat, activer, tester, desactiver, entretenir, appareil };
})();
