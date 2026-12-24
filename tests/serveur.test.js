// Teste serveur/Code.gs avec la fausse version des services Google. Lancer : node tests/serveur.test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { creerGAS } = require('../serveur/gas-mock.js');

const code = fs.readFileSync(path.join(__dirname, '../serveur/Code.gs'), 'utf8');
const contexte = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../catalogue.js'), 'utf8') + ';this.CATALOGUE_DEFAUT=CATALOGUE_DEFAUT;', contexte);
const CATALOGUE = contexte.CATALOGUE_DEFAUT;

let memoire = null;
const gas = creerGAS({ charger: () => memoire, sauver: e => { memoire = e; } });
memoire = gas.etat;
const serveur = () => gas.executer(code); // nouvelle instance à chaque appel, comme chez Google
const appel = (corps) => JSON.parse(serveur().doPost({ postData: { contents: JSON.stringify(Object.assign({ k: memoire.props.CLE }, corps)) } }).getContent());
const notifs = () => gas.notifications.splice(0);
let ok = 0;
const test = (nom, f) => { f(); ok++; console.log('✓ ' + nom); };

serveur().installer();
// Un appareil inscrit aux notifications Firebase : notifs() renvoie ce qu'il reçoit.
memoire.props.FCM_COMPTE_SERVICE = JSON.stringify({ project_id: 'essai', client_email: 'x@essai.iam.gserviceaccount.com', private_key: 'cle' });
appel({ action: 'abonner', jeton: 'jeton-test-' + 'x'.repeat(30), prenom: 'Test', appareil: 'iPhone' });

test('mauvaise clé refusée', () => {
  const r = JSON.parse(serveur().doPost({ postData: { contents: JSON.stringify({ k: 'faux', action: 'etat' }) } }).getContent());
  assert.strictEqual(r.ok, false);
});

test('catalogue initialisé une seule fois', () => {
  appel({ action: 'initCatalogue', items: CATALOGUE });
  const r = appel({ action: 'initCatalogue', items: CATALOGUE });
  assert.strictEqual(r.catalogue.length, CATALOGUE.length);
  assert.strictEqual(r.catalogue.find(i => i.id === 'bonbonne').urgent, true);
});

test('demande immédiate → notification, et pas de doublon au renvoi', () => {
  appel({ action: 'demande', id: 'a1', element: 'coucher' });
  const r = appel({ action: 'demande', id: 'a1', element: 'coucher' });
  assert.strictEqual(r.demandes.filter(d => d.id === 'a1').length, 1);
  const n = notifs();
  assert.strictEqual(n.length, 1);
  assert.strictEqual(n[0].priority, 4);
  assert.ok(n[0].message.includes('Je vais me coucher'));
});

test('« j\'arrive » prévient les autres', () => {
  const r = appel({ action: 'statut', id: 'a1', statut: 'vu', par: 'Marie' });
  assert.strictEqual(r.demandes.find(d => d.id === 'a1').par, 'Marie');
  assert.ok(notifs()[0].title.includes('Marie'));
});

test('courses : un produit une seule fois ; ajout par la famille sans notification', () => {
  appel({ action: 'demande', id: 'c1', element: 'bacon' });
  appel({ action: 'demande', id: 'c2', element: 'bacon' });
  assert.strictEqual(notifs().length, 1);
  const r = appel({ action: 'demande', id: 'c3', element: 'chips', de: 'Paul' });
  assert.strictEqual(notifs().length, 0);
  assert.strictEqual(r.demandes.filter(d => d.type === 'courses' && d.statut === 'nouveau').length, 2);
});

test('bonbonne vide → réserve diminue, passe dans les courses au seuil', () => {
  let r = appel({ action: 'stock', valeur: 2 });
  assert.strictEqual(r.stock, 2);
  appel({ action: 'demande', id: 'b1', element: 'bonbonne' });
  r = appel({ action: 'etat' });
  assert.strictEqual(r.stock, 1);
  assert.ok(r.demandes.some(d => d.element === 'bonbonne-achat' && d.statut === 'nouveau'));
  const n = notifs();
  assert.strictEqual(n[0].priority, 5);
  assert.ok(n.some(x => x.title.includes('Réserve')));
  r = appel({ action: 'stock', delta: 3 });
  assert.strictEqual(r.stock, 4);
});

test('relance après 10 minutes sans réponse, au maximum 3 fois', () => {
  appel({ action: 'demande', id: 'v1', element: 'colis' });
  notifs();
  const d = memoire.feuilles.Demandes.find(l => l[0] === 'v1');
  d[1] = new Date(Date.now() - 60 * 60000); // demandée il y a 1 h
  for (let i = 0; i < 5; i++) serveur().tacheReguliere();
  assert.strictEqual(notifs().filter(n => n.title.includes('Toujours')).length, 3);
});

test('catalogue modifiable : photo, pictogramme, masquer', () => {
  const photo = 'data:image/jpeg;base64,' + Buffer.from('image').toString('base64');
  const r1 = appel({ action: 'photo', data: photo });
  assert.ok(/^p_/.test(r1.photoId));
  appel({ action: 'catalogue', item: { id: 'coucher', type: 'maintenant', cat: 'besoins', emoji: '🛏️', image: r1.photoId, fr: 'Mon lit', en: 'My bed' } });
  const r2 = appel({ action: 'catalogue', item: { type: 'courses', cat: 'frais', emoji: '🥣', fr: 'Yaourt', en: 'Yoghurt', image: 'https://static.arasaac.org/pictograms/2398/2398_300.png' } });
  const the = r2.catalogue.find(i => i.id === 'coucher');
  assert.strictEqual(the.fr, 'Mon lit');
  assert.strictEqual(the.image, r1.photoId);
  assert.ok(r2.catalogue.some(i => i.fr === 'Yaourt' && i.image.includes('arasaac')));
  const lu = appel({ action: 'lirePhoto', id: r1.photoId });
  assert.strictEqual(lu.data, photo);
  assert.throws(() => { const r = appel({ action: 'photo', data: 'javascript:alert(1)' }); if (!r.ok) throw new Error(); });
  const r3 = appel({ action: 'catalogue', item: Object.assign({}, the, { actif: false }) });
  assert.strictEqual(r3.catalogue.find(i => i.id === 'coucher').actif, false);
});

test('photo prise par lui → envie', () => {
  const r = appel({ action: 'photoLibre', id: 'ph1', data: 'data:image/jpeg;base64,AAAA' });
  const d = r.demandes.find(x => x.id === 'ph1');
  assert.strictEqual(d.type, 'envie');
  assert.ok(/^p_/.test(d.image));
});

test('message de la famille, vu par lui → notification', () => {
  appel({ action: 'message', id: 'm1', element: 'm-10min', de: 'Marie' });
  let r = appel({ action: 'etat' });
  assert.strictEqual(r.messages[0].lu, false);
  notifs();
  r = appel({ action: 'lu', id: 'm1' });
  assert.strictEqual(r.messages[0].lu, true);
  assert.ok(notifs()[0].message.includes('Marie'));
});

test('rappel déclenché à l\'heure, une seule fois, alerte si non fait', () => {
  const maintenant = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date());
  appel({ action: 'rappel', item: { heure: maintenant, jours: 'tous', emoji: '💊', fr: 'Médicaments', en: 'Medicine' } });
  appel({ action: 'rappel', item: { heure: '03:00', jours: 'lun', emoji: '🦷', fr: 'Dents', en: 'Teeth' } });
  serveur().tacheReguliere();
  serveur().tacheReguliere();
  let r = appel({ action: 'etat' });
  const rappels = r.demandes.filter(d => d.type === 'rappel');
  assert.strictEqual(rappels.length, 1);
  assert.strictEqual(rappels[0].fr, 'Médicaments');
  memoire.feuilles.Demandes.find(l => l[0] === rappels[0].id)[1] = new Date(Date.now() - 30 * 60000);
  notifs();
  serveur().tacheReguliere();
  assert.ok(notifs().some(n => n.title.includes('Rappel')));
  r = appel({ action: 'supprimerRappel', id: r.rappels.find(x => x.fr === 'Dents').id });
  assert.strictEqual(r.rappels.length, 1);
});

test('présence de la famille', () => {
  appel({ action: 'presence', prenom: 'Marie', statut: 'travail' });
  const r = appel({ action: 'presence', prenom: 'marie', statut: 'maison' });
  assert.strictEqual(r.famille.length, 1);
  assert.strictEqual(r.famille[0].statut, 'maison');
});

test('résumé du soir et archivage', () => {
  notifs();
  serveur().resumeDuSoir();
  assert.ok(notifs()[0].title.includes('Courses à faire'));
  const d = memoire.feuilles.Demandes.find(l => l[0] === 'a1');
  appel({ action: 'statut', id: 'a1', statut: 'fait', par: 'Marie' });
  d[12] = new Date(Date.now() - 40 * 86400000);
  serveur().resumeDuSoir();
  assert.ok(memoire.feuilles.Archive.some(l => l[0] === 'a1'));
  assert.ok(!memoire.feuilles.Demandes.some(l => l[0] === 'a1'));
});

test('agenda : calendrier Apple (.ics) avec répétitions, journées entières, exceptions', () => {
  const paris = (dans, h, mi) => { // date « murale » de Paris dans N jours, au format .ics local
    const d = new Date(Date.now() + dans * 86400000);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
    return p.year + p.month + p.day + (h == null ? '' : 'T' + String(h).padStart(2, '0') + String(mi || 0).padStart(2, '0') + '00');
  };
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0',
    'BEGIN:VEVENT', 'UID:kine', 'DTSTART;TZID=Europe/Paris:' + paris(-14, 10, 30), 'DTEND;TZID=Europe/Paris:' + paris(-14, 11, 15),
    'RRULE:FREQ=DAILY', 'EXDATE;TZID=Europe/Paris:' + paris(2, 10, 30), 'SUMMARY:Kiné', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:kine', 'RECURRENCE-ID;TZID=Europe/Paris:' + paris(3, 10, 30), 'DTSTART;TZID=Europe/Paris:' + paris(3, 15, 0),
    'DTEND;TZID=Europe/Paris:' + paris(3, 16, 0), 'SUMMARY:Kiné (déplacé)', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:anniv', 'DTSTART;VALUE=DATE:' + paris(1), 'DTEND;VALUE=DATE:' + paris(2), 'SUMMARY:Anniversaire de Marie', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:docteur', 'DTSTART;TZID=Europe/Paris:' + paris(0, 23, 0), 'DURATION:PT30M', 'SUMMARY:Docteur Martin\\, contrôle',
    'LOCATION:Cabinet\\, 3 rue', '  des Lilas', 'END:VEVENT', // ligne repliée : l'espace de tête est retiré
    'BEGIN:VEVENT', 'UID:annule', 'DTSTART;TZID=Europe/Paris:' + paris(1, 9, 0), 'STATUS:CANCELLED', 'SUMMARY:Annulé', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:loin', 'DTSTART;TZID=Europe/Paris:' + paris(20, 9, 0), 'SUMMARY:Trop loin', 'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  let telecharges = 0;
  const g = creerGAS({ telecharger: (url) => { telecharges++; assert.ok(url.startsWith('https://p01-caldav')); return ics; } });
  const s = () => g.executer(code);
  s().installer();
  const k = g.etat.props.CLE;
  const a = (corps) => JSON.parse(s().doPost({ postData: { contents: JSON.stringify(Object.assign({ k }, corps)) } }).getContent());
  assert.strictEqual(a({ action: 'etat' }).agenda.length, 0);
  assert.strictEqual(a({ action: 'agenda', lien: 'javascript:alert(1)' }).ok, false);
  const r = a({ action: 'agenda', lien: 'webcal://p01-caldav.icloud.com/published/2/abc' });
  assert.strictEqual(r.agendaLien, true);
  const titres = r.agenda.map(x => x.titre);
  assert.ok(titres.includes('Anniversaire de Marie'));
  assert.ok(titres.includes('Docteur Martin, contrôle'));
  assert.strictEqual(r.agenda.find(x => x.titre.startsWith('Docteur')).lieu, 'Cabinet, 3 rue des Lilas');
  assert.ok(r.agenda.find(x => x.titre.startsWith('Anniv')).journee);
  assert.ok(!titres.includes('Annulé') && !titres.includes('Trop loin'));
  const kines = r.agenda.filter(x => x.titre === 'Kiné');
  assert.strictEqual(kines.length, 8 - 2); // 8 jours, moins l'exception et l'occurrence déplacée
  assert.ok(titres.includes('Kiné (déplacé)'));
  const heure = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(kines[0].debut));
  assert.strictEqual(heure, '10:30');
  a({ action: 'etat' });
  assert.strictEqual(telecharges, 1, 'le calendrier est gardé en cache');
});

test('notifications Firebase : abonnement, envoi, « s\'en occupe » pas renvoyé à soi, appareil périmé retiré', () => {
  let m = null;
  const perimes = new Set();
  const g = creerGAS({ charger: () => m, sauver: x => { m = x; }, reponsePush: j => (perimes.has(j) ? 404 : 200) });
  m = g.etat;
  const s = () => g.executer(code);
  s().installer();
  const a = (corps) => JSON.parse(s().doPost({ postData: { contents: JSON.stringify(Object.assign({ k: m.props.CLE }, corps)) } }).getContent());
  a({ action: 'initCatalogue', items: CATALOGUE });
  const jMarie = 'jeton-marie-' + 'x'.repeat(30), jPaul = 'jeton-paul-' + 'x'.repeat(30);

  // Sans compte de service : on garde la liste, rien ne part vers Firebase.
  let r = a({ action: 'abonner', jeton: jMarie, prenom: 'Marie', appareil: 'iPhone', essai: true });
  assert.deepStrictEqual(r.abonnes, [{ prenom: 'Marie', appareil: 'iPhone' }]);
  assert.strictEqual(r.push, false);
  assert.strictEqual(g.push.length, 0);
  assert.strictEqual(r.abonnes.some(x => x.jeton), false, 'les jetons ne sont jamais renvoyés aux appareils');

  m.props.FCM_COMPTE_SERVICE = JSON.stringify({ project_id: 'essai', client_email: 'x@essai.iam.gserviceaccount.com', private_key: 'cle' });
  a({ action: 'abonner', jeton: jMarie, prenom: 'Marie', appareil: 'iPhone' }); // même jeton : pas de doublon
  r = a({ action: 'abonner', jeton: jPaul, prenom: 'Paul', appareil: 'iPhone', essai: true });
  assert.strictEqual(r.abonnes.length, 2);
  assert.strictEqual(r.push, true);
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jPaul], 'le test ne part que vers cet appareil');

  a({ action: 'demande', id: 'u1', element: 'mal' });
  let envois = g.push.splice(0);
  assert.strictEqual(envois.length, 2);
  assert.strictEqual(envois[0].data.urgent, '1');
  assert.strictEqual(envois[0].webpush.headers.Urgency, 'high');

  a({ action: 'statut', id: 'u1', statut: 'vu', par: 'Marie' });
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jPaul]);

  perimes.add(jPaul);
  a({ action: 'demande', id: 'u2', element: 'coucher' });
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jMarie]);
  r = a({ action: 'etat' });
  assert.deepStrictEqual(r.abonnes.map(x => x.prenom), ['Marie']);

  r = a({ action: 'desabonner', jeton: jMarie });
  assert.strictEqual(r.abonnes.length, 0);
});

console.log(`\n${ok} tests réussis`);
