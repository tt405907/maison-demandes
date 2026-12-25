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
// Comptes de la famille : session(prénom) crée le compte (code 1234) une fois et renvoie la session de cet appareil.
const sessions = {};
const session = (prenom) => sessions[prenom] || (sessions[prenom] = appel({ action: 'creerCompte', prenom, code: '1234', appareil: 'iPhone' }).session);
const par = (prenom, corps) => appel(Object.assign({ session: session(prenom) }, corps));
// Un appareil inscrit aux notifications Firebase : notifs() renvoie ce qu'il reçoit.
memoire.props.FCM_COMPTE_SERVICE = JSON.stringify({ project_id: 'essai', client_email: 'x@essai.iam.gserviceaccount.com', private_key: 'cle' });
par('Test', { action: 'abonner', jeton: 'jeton-test-' + 'x'.repeat(30), appareil: 'iPhone' });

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
  const r = par('Marie', { action: 'statut', id: 'a1', statut: 'vu' });
  assert.strictEqual(r.demandes.find(d => d.id === 'a1').par, 'Marie');
  assert.ok(notifs()[0].title.includes('Marie'));
});

test('courses : un produit une seule fois ; ajout par la famille sans notification', () => {
  appel({ action: 'demande', id: 'c1', element: 'bacon' });
  appel({ action: 'demande', id: 'c2', element: 'bacon' });
  assert.strictEqual(notifs().length, 0, 'pas de notification tout de suite');
  const r = par('Paul', { action: 'demande', id: 'c3', element: 'chips' });
  assert.strictEqual(notifs().length, 0);
  assert.strictEqual(r.demandes.filter(d => d.type === 'courses' && d.statut === 'nouveau').length, 2);
});

test('courses : une seule notification regroupée, 10 min après son dernier ajout ; retirer ne prévient personne', () => {
  const vieillir = (id, minutes) => { memoire.feuilles.Demandes.find(l => l[0] === id)[1] = new Date(Date.now() - minutes * 60000); };
  appel({ action: 'demande', id: 'g1', element: 'lait' });
  appel({ action: 'demande', id: 'g2', element: 'oeufs' });
  appel({ action: 'demande', id: 'g3', element: 'glace' });
  appel({ action: 'statut', id: 'g3', statut: 'annule' }); // il se ravise
  appel({ action: 'demande', id: 'g4', element: 'cap3000' });
  assert.strictEqual(notifs().length, 0, 'ni ajout ni retrait notifiés sur le moment');
  vieillir('c1', 12); vieillir('g1', 12); vieillir('g2', 3); vieillir('g4', 12);
  serveur().tacheReguliere();
  assert.strictEqual(notifs().length, 0, 'dernier ajout il y a 3 min : on attend encore');
  vieillir('g2', 11);
  serveur().tacheReguliere();
  const n = notifs();
  assert.strictEqual(n.length, 2, 'une pour les courses, une pour « pour plus tard »');
  const courses = n.find(x => x.title.includes('Courses'));
  assert.ok(courses.message.includes('Lait') && courses.message.includes('Œufs'), courses.message);
  assert.ok(!courses.message.includes('Glace'), 'produit retiré entre-temps : absent');
  assert.ok(courses.message.includes('Bacon'));
  assert.ok(!courses.message.includes('Chips'), 'ajout par la famille : jamais annoncé');
  assert.ok(n.some(x => x.title.includes('Pour plus tard') && x.message.includes('Cap 3000')));
  serveur().tacheReguliere();
  assert.strictEqual(notifs().length, 0, 'annoncé une seule fois');
  appel({ action: 'statut', id: 'g1', statut: 'annule' });
  assert.strictEqual(notifs().length, 0, 'retirer un produit déjà annoncé : rien');
  ['g2', 'g4'].forEach(id => appel({ action: 'statut', id, statut: 'annule' }));
});

test('besoin annulé : la notification « Annulé » porte la même étiquette que la demande (elle la remplace)', () => {
  appel({ action: 'demande', id: 't1', element: 'mal' });
  const [envoi] = notifs();
  assert.strictEqual(envoi.tag, 'd-t1');
  appel({ action: 'statut', id: 't1', statut: 'annule' });
  const [annule] = notifs();
  assert.ok(annule.title.includes('Annulé'));
  assert.strictEqual(annule.tag, 'd-t1');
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
  par('Marie', { action: 'message', id: 'm1', element: 'm-10min' });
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
  par('Marie', { action: 'presence', statut: 'travail' });
  const r = par('Marie', { action: 'presence', statut: 'maison' });
  assert.strictEqual(r.famille.length, 1);
  assert.strictEqual(r.famille[0].statut, 'maison');
});

test('résumé du soir et archivage', () => {
  notifs();
  serveur().resumeDuSoir();
  assert.ok(notifs()[0].title.includes('Courses à faire'));
  const d = memoire.feuilles.Demandes.find(l => l[0] === 'a1');
  par('Marie', { action: 'statut', id: 'a1', statut: 'fait' });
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
  const sMarie = a({ action: 'creerCompte', prenom: 'Marie', code: '1111' }).session;
  const sPaul = a({ action: 'creerCompte', prenom: 'Paul', code: '2222' }).session;

  // Sans compte de service : on garde la liste, rien ne part vers Firebase.
  let r = a({ action: 'abonner', session: sMarie, jeton: jMarie, appareil: 'iPhone', essai: true });
  assert.deepStrictEqual(r.abonnes, [{ prenom: 'Marie', appareil: 'iPhone' }]);
  assert.strictEqual(r.push, false);
  assert.strictEqual(g.push.length, 0);
  assert.strictEqual(r.abonnes.some(x => x.jeton), false, 'les jetons ne sont jamais renvoyés aux appareils');

  m.props.FCM_COMPTE_SERVICE = JSON.stringify({ project_id: 'essai', client_email: 'x@essai.iam.gserviceaccount.com', private_key: 'cle' });
  a({ action: 'abonner', session: sMarie, jeton: jMarie, appareil: 'iPhone' }); // même jeton : pas de doublon
  r = a({ action: 'abonner', session: sPaul, jeton: jPaul, prenom: 'Marie', appareil: 'iPhone', essai: true }); // le prénom annoncé est ignoré
  assert.deepStrictEqual(r.abonnes.map(x => x.prenom), ['Marie', 'Paul']);
  assert.strictEqual(r.push, true);
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jPaul], 'le test ne part que vers cet appareil');

  a({ action: 'demande', id: 'u1', element: 'mal' });
  let envois = g.push.splice(0);
  assert.strictEqual(envois.length, 2);
  assert.strictEqual(envois[0].data.urgent, '1');
  assert.strictEqual(envois[0].webpush.headers.Urgency, 'high');

  a({ action: 'statut', session: sMarie, id: 'u1', statut: 'vu' });
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jPaul]);

  perimes.add(jPaul);
  a({ action: 'demande', id: 'u2', element: 'coucher' });
  assert.deepStrictEqual(g.push.splice(0).map(x => x.token), [jMarie]);
  r = a({ action: 'etat' });
  assert.deepStrictEqual(r.abonnes.map(x => x.prenom), ['Marie']);

  r = a({ action: 'desabonner', jeton: jMarie });
  assert.strictEqual(r.abonnes.length, 0);
});

test('comptes : création, prénom unique, connexion avec le code, blocage après 5 erreurs, session obligatoire', () => {
  let r = appel({ action: 'creerCompte', prenom: '  Théo ', code: '4321', appareil: 'iPhone' });
  assert.ok(r.session && r.session.length > 30);
  assert.strictEqual(r.moi, 'Théo');
  assert.ok(r.comptes.includes('Théo'));
  const ligne = memoire.feuilles.Comptes.find(l => l[0] === 'Théo');
  assert.ok(!ligne.includes('4321'), 'le code n\'est jamais gardé en clair');

  for (const doublon of ['theo', 'THÉO', 'Theo ']) {
    assert.ok(/prenom pris/.test(appel({ action: 'creerCompte', prenom: doublon, code: '1111' }).erreur), doublon + ' refusé');
  }
  assert.ok(/code/.test(appel({ action: 'creerCompte', prenom: 'Léa', code: '12a4' }).erreur), 'code à 4 chiffres seulement');
  assert.ok(/code/.test(appel({ action: 'creerCompte', prenom: 'Léa', code: '123' }).erreur));

  r = appel({ action: 'connexion', prenom: 'theo', code: '4321', appareil: 'iPad' });
  assert.strictEqual(r.moi, 'Théo');
  const sTheo = r.session;
  assert.strictEqual(memoire.feuilles.Sessions.filter(l => l[1] === 'Théo').length, 2, 'une session par appareil');

  // Le prénom vient de la session : impossible de répondre au nom d'un autre.
  appel({ action: 'demande', id: 'id1', element: 'coucher' });
  notifs();
  r = appel({ action: 'statut', session: sTheo, id: 'id1', statut: 'vu', par: 'Marie' });
  assert.strictEqual(r.demandes.find(d => d.id === 'id1').par, 'Théo');
  assert.ok(notifs()[0].title.includes('Théo'));
  r = appel({ action: 'statut', id: 'id1', statut: 'fait', par: 'Marie' });
  assert.strictEqual(r.demandes.find(d => d.id === 'id1').par, 'Théo', 'sans session, le prénom annoncé est ignoré');
  assert.ok(/session/.test(appel({ action: 'presence', prenom: 'Marie', statut: 'travail' }).erreur));
  assert.ok(/session/.test(appel({ action: 'demande', id: 'id2', element: 'chips', de: 'Marie' }).erreur));
  assert.ok(/session/.test(appel({ action: 'abonner', jeton: 'x'.repeat(40) }).erreur));
  assert.ok(/session/.test(appel({ action: 'etat', session: 'jfausse' }).erreur), 'session inconnue : il faut se reconnecter');

  // Son « Done » sur un rappel garde son prénom (réglage NOM), sans session.
  appel({ action: 'demande', id: 'id3', element: 'coucher' });
  r = appel({ action: 'statut', id: 'id3', statut: 'fait', par: r.nom || 'Il' });
  assert.strictEqual(r.demandes.find(d => d.id === 'id3').par, r.nom);

  for (let i = 1; i <= 4; i++) assert.ok(/code faux/.test(appel({ action: 'connexion', prenom: 'Théo', code: '0000' }).erreur));
  assert.ok(/bloque/.test(appel({ action: 'connexion', prenom: 'Théo', code: '0000' }).erreur), '5e erreur : bloqué');
  assert.ok(/bloque/.test(appel({ action: 'connexion', prenom: 'Théo', code: '4321' }).erreur), 'même le bon code attend 15 minutes');
  const compte = memoire.feuilles.Comptes.find(l => l[0] === 'Théo');
  compte[5] = new Date(Date.now() - 1000); // 15 minutes plus tard
  assert.strictEqual(appel({ action: 'connexion', prenom: 'Théo', code: '4321' }).moi, 'Théo');
  assert.ok(/compte inconnu/.test(appel({ action: 'connexion', prenom: 'Personne', code: '1234' }).erreur));

  r = appel({ action: 'deconnexion', session: sTheo });
  assert.ok(r.ok);
  assert.ok(/session/.test(appel({ action: 'etat', session: sTheo }).erreur), 'session fermée');
  notifs();
});
test('catalogue : un vieux Sheet (sans colonne groupe) est complété une fois, sans rien écraser', () => {
  let m = null;
  const g = creerGAS({ charger: () => m, sauver: x => { m = x; } });
  m = g.etat;
  const s = () => g.executer(code);
  s().installer();
  // Sheet créé avant les groupes : pas de colonne « groupe », anciennes tuiles uniques.
  m.feuilles.Catalogue = [
    ['id', 'type', 'cat', 'emoji', 'image', 'fr', 'en', 'urgent', 'actif'],
    ['soda', 'courses', 'boire', '🥤', '', 'Soda', 'Soda', false, true],
    ['beurre', 'courses', 'frais', '🧈', 'p_photo1', 'Beurre', 'Butter', false, true],
    ['fromage', 'courses', 'frais', '🧀', '', 'Fromage', 'Cheese', false, true],
    ['lait', 'courses', 'frais', '🥛', '', 'Lait', 'Milk', false, true],
    ['coca', 'courses', 'boire', '🥤', 'p_coca', 'Coca maison', 'Coke', false, true],
    ['jus', 'courses', 'boire', '🧃', '', 'Jus', 'Juice', false, true],
  ];
  const a = (corps) => JSON.parse(s().doPost({ postData: { contents: JSON.stringify(Object.assign({ k: m.props.CLE }, corps)) } }).getContent());
  let r = a({ action: 'etat' });
  assert.strictEqual(r.catalogueVersion, 0);
  const remplaces = ['soda', 'poulet', 'viande', 'fromage', 'beurre', 'pain'];
  r = a({ action: 'completerCatalogue', version: 2, items: CATALOGUE, remplaces });
  assert.ok(m.feuilles.Catalogue[0].includes('groupe'), 'colonne groupe ajoutée');
  const item = id => r.catalogue.find(i => i.id === id);
  assert.strictEqual(item('lait').groupe, 'lait');
  assert.strictEqual(item('lait').image, 'images/lait.jpg', 'photo remplie car vide');
  assert.strictEqual(item('coca').image, 'p_coca', 'photo de la famille gardée');
  assert.strictEqual(item('coca').fr, 'Coca maison', 'nom de la famille gardé');
  assert.strictEqual(item('coca').groupe, 'sodas');
  for (const id of ['lait-entier', 'ribs', 'gigot', 'frites-surgelees', 'sprite', 'baguette']) assert.ok(item(id), id + ' ajouté');
  assert.strictEqual(item('ribs').groupe, 'porc');
  assert.strictEqual(item('soda').actif, false, 'ancienne tuile remplacée : cachée');
  assert.strictEqual(item('fromage').actif, false);
  assert.strictEqual(item('beurre').actif, true, 'ancienne tuile avec une photo de la famille : gardée');
  assert.strictEqual(item('jus').actif, true, 'produit hors liste : pas touché');
  assert.strictEqual(r.catalogueVersion, 2);
  const nb = r.catalogue.length;
  r = a({ action: 'completerCatalogue', version: 2, items: CATALOGUE, remplaces });
  assert.strictEqual(r.catalogue.length, nb, 'une seule fois par version');

  // Version 3 : nouveaux noms et groupes, seulement là où la famille n'a rien changé.
  const ligne = id => m.feuilles.Catalogue.find(l => l[0] === id);
  const col = n => m.feuilles.Catalogue[0].indexOf(n);
  ligne('saucisses')[col('groupe')] = 'porc'; ligne('saucisses')[col('fr')] = 'Saucisses'; ligne('saucisses')[col('en')] = 'Sausages';
  ligne('glace')[col('fr')] = 'Glace de mamie'; // changé à la main
  const corrections = [
    { id: 'saucisses', avant: { groupe: 'porc', fr: 'Saucisses', en: 'Sausages' }, apres: { groupe: 'saucisses', fr: 'Saucisses de Toulouse', en: 'Toulouse sausages' } },
    { id: 'glace', avant: { fr: 'Glace', en: 'Ice cream' }, apres: { fr: 'Glace vanille', en: 'Vanilla ice cream' } },
  ];
  r = a({ action: 'completerCatalogue', version: 3, items: CATALOGUE, remplaces, corrections });
  assert.strictEqual(item('saucisses').groupe, 'saucisses');
  assert.strictEqual(item('saucisses').fr, 'Saucisses de Toulouse');
  assert.strictEqual(item('glace').fr, 'Glace de mamie', 'nom changé par la famille : gardé');
  for (const id of ['magnum-white', 'saucisses-anglaises', 'sandwich-blanc', 'savon-liquide']) assert.ok(item(id), id + ' ajouté');
});
console.log(`\n${ok} tests réussis`);
