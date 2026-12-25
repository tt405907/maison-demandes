// Imitation minimale des services Google Apps Script, pour faire tourner serveur/Code.gs
// tel quel dans le navigateur (mode essai) et dans Node (tests). Ce fichier n'est PAS copié chez Google.
(function (racine) {
  function creerGAS(options) {
    options = options || {};
    const etat = (options.charger && options.charger()) || { feuilles: {}, props: {} };
    const notifications = [];
    const push = []; // messages envoyés à Firebase ; options.reponsePush(jeton) → code HTTP (200 par défaut)
    // notifications : les mêmes, en résumé { title, message, priority } (un par appareil inscrit).
    const sauver = () => options.sauver && options.sauver(etat);

    function Feuille(nom) {
      const lignes = () => etat.feuilles[nom];
      const derniere = () => { const l = lignes(); let n = l.length; while (n > 0 && !(l[n - 1] || []).some(x => x !== '' && x != null)) n--; return n; };
      const largeur = () => lignes().reduce((m, l) => Math.max(m, (l || []).length), 0);
      function plage(r, c, nr, nc) {
        nr = nr || 1; nc = nc || 1;
        const p = {
          getValues() {
            const out = [];
            for (let i = 0; i < nr; i++) {
              const l = lignes()[r - 1 + i] || [];
              const ligne = [];
              for (let j = 0; j < nc; j++) ligne.push(l[c - 1 + j] === undefined || l[c - 1 + j] === null ? '' : l[c - 1 + j]);
              out.push(ligne);
            }
            return out;
          },
          getValue() { return p.getValues()[0][0]; },
          setValues(v) {
            v.forEach((ligne, i) => {
              const idx = r - 1 + i;
              while (lignes().length <= idx) lignes().push([]);
              ligne.forEach((x, j) => { lignes()[idx][c - 1 + j] = x; });
            });
            sauver();
            return p;
          },
          setValue(x) { return p.setValues([[x]]); },
          setFontWeight() { return p; },
          setNumberFormat() { return p; },
        };
        return p;
      }
      return {
        getName: () => nom,
        getLastRow: derniere,
        getLastColumn: largeur,
        appendRow(ligne) { lignes().splice(derniere(), 0, ligne.slice()); sauver(); },
        getRange: plage,
        getDataRange: () => plage(1, 1, Math.max(1, derniere()), Math.max(1, largeur())),
        deleteRow(n) { lignes().splice(n - 1, 1); sauver(); },
        clearContents() { etat.feuilles[nom] = []; sauver(); },
        setFrozenRows() {},
      };
    }

    const classeur = {
      getSheetByName: (nom) => (etat.feuilles[nom] ? Feuille(nom) : null),
      insertSheet: (nom) => { etat.feuilles[nom] = []; sauver(); return Feuille(nom); },
      setSpreadsheetTimeZone() {},
    };

    function formatDate(date, tz, format) {
      const parts = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
        .formatToParts(new Date(date)).forEach(x => { parts[x.type] = x.value; });
      const u = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday) + 1;
      return format.replace('yyyy', parts.year).replace('MM', parts.month).replace('dd', parts.day)
        .replace('HH', parts.hour).replace('mm', parts.minute).replace('u', String(u));
    }

    const constructeur = { timeBased() { return constructeur; }, everyMinutes() { return constructeur; }, atHour() { return constructeur; },
      everyDays() { return constructeur; }, inTimezone() { return constructeur; }, create() { return {}; } };

    const services = {
      SpreadsheetApp: { getActive: () => classeur },
      PropertiesService: { getScriptProperties: () => ({
        getProperty: (k) => (k in etat.props ? etat.props[k] : null),
        setProperty: (k, v) => { etat.props[k] = String(v); sauver(); },
      }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (s) => ({ setMimeType() { return this; }, getContent: () => s }) },
      UrlFetchApp: { fetchAll: (requetes) => requetes.map(r => services.UrlFetchApp.fetch(r.url, r)), fetch: (url, o) => {
        if (/^https:\/\/oauth2\.googleapis\.com\/token/.test(url)) return { getResponseCode: () => 200, getContentText: () => '{"access_token":"jeton-essai"}' };
        if (/^https:\/\/fcm\.googleapis\.com\//.test(url)) {
          const m = JSON.parse(o.payload).message;
          const code = options.reponsePush ? options.reponsePush(m.token) : 200;
          if (code === 200) {
            push.push(m);
            notifications.push({ title: m.data.titre, message: m.data.message, priority: Number(m.data.priorite), tag: m.data.tag });
          }
          return { getResponseCode: () => code, getContentText: () => (code === 200 ? '{}' : '{"error":{"status":"NOT_FOUND"}}') };
        }
        // Autres adresses (agenda .ics) : options.telecharger(url) → texte, sinon requête synchrone du navigateur.
        let texte = null, code = 200;
        if (options.telecharger) texte = options.telecharger(url);
        else if (typeof XMLHttpRequest !== 'undefined') {
          try { const x = new XMLHttpRequest(); x.open('GET', url, false); x.send(); code = x.status; texte = x.responseText; } catch (e) { code = 0; }
        }
        if (texte == null && code === 200) code = 404;
        return { getResponseCode: () => code, getContentText: () => texte || '' };
      } },
      CacheService: { getScriptCache: () => ({
        get: (k) => { const c = (etat.cache || {})[k]; return c && c.fin > Date.now() ? c.v : null; },
        put: (k, v, s) => { etat.cache = etat.cache || {}; etat.cache[k] = { v, fin: Date.now() + s * 1000 }; },
        remove: (k) => { if (etat.cache) delete etat.cache[k]; },
      }) },
      ScriptApp: { getProjectTriggers: () => [], deleteTrigger() {}, newTrigger: () => constructeur },
      Utilities: {
        formatDate,
        computeRsaSha256Signature: () => [1, 2, 3],
        // Empreinte d'imitation (pas cryptographique) : il suffit qu'elle soit stable et différente d'un texte à l'autre.
        DigestAlgorithm: { SHA_256: 'SHA_256' }, Charset: { UTF_8: 'UTF_8' },
        computeDigest: (algo, texte) => {
          const octets = [];
          let h = 2166136261;
          for (let tour = 0; tour < 32; tour++) {
            for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i) + tour; h = Math.imul(h, 16777619) >>> 0; }
            octets.push(h & 255);
          }
          return octets;
        },
        getUuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, () => Math.floor(Math.random() * 16).toString(16)),
        base64EncodeWebSafe: (x) => (typeof Buffer !== 'undefined' ? Buffer.from(typeof x === 'string' ? x : Uint8Array.from(x)).toString('base64')
          : btoa(typeof x === 'string' ? unescape(encodeURIComponent(x)) : String.fromCharCode(...x))).replace(/\+/g, '-').replace(/\//g, '_'),
      },
      Logger: { log: (m) => options.journal && options.journal(m) },
      console: { log() {}, error: (m) => options.journal && options.journal(m) },
    };

    // Charge Code.gs dans ce faux environnement. Une nouvelle instance par appel, comme chez Google.
    function executer(code) {
      const noms = Object.keys(services);
      const fabrique = new Function(...noms, code + '\nreturn { installer, doGet, doPost, tacheReguliere, resumeDuSoir, testerNotification, changerCle };');
      return fabrique(...noms.map(n => services[n]));
    }

    return { executer, etat, notifications, push };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { creerGAS };
  else racine.creerGAS = creerGAS;
})(this);
