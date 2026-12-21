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
  appel({ action: 'demande', id: 'a1', element: 'the' });
  const r = appel({ action: 'demande', id: 'a1', element: 'the' });
  assert.strictEqual(r.demandes.filter(d => d.id === 'a1').length, 1);
  const n = notifs();
  assert.strictEqual(n.length, 1);
  assert.strictEqual(n[0].priority, 4);
  assert.ok(n[0].message.includes('Un thé'));
});

test('« j\'arrive » prévient les autres', () => {
  const r = appel({ action: 'statut', id: 'a1', statut: 'vu', par: 'Marie' });
  assert.strictEqual(r.demandes.find(d => d.id === 'a1').par, 'Marie');
  assert.ok(notifs()[0].title.includes('Marie'));
});

test('courses : un produit une seule fois ; ajout par la famille sans notification', () => {
  appel({ action: 'demande', id: 'c1', element: 'poulet' });
  appel({ action: 'demande', id: 'c2', element: 'poulet' });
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
  appel({ action: 'demande', id: 'v1', element: 'viens' });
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
  appel({ action: 'catalogue', item: { id: 'the', type: 'maintenant', cat: 'besoins', emoji: '🍵', image: r1.photoId, fr: 'Mon thé', en: 'My tea' } });
  const r2 = appel({ action: 'catalogue', item: { type: 'courses', cat: 'frais', emoji: '🥣', fr: 'Yaourt', en: 'Yoghurt', image: 'https://static.arasaac.org/pictograms/2398/2398_300.png' } });
  const the = r2.catalogue.find(i => i.id === 'the');
  assert.strictEqual(the.fr, 'Mon thé');
  assert.strictEqual(the.image, r1.photoId);
  assert.ok(r2.catalogue.some(i => i.fr === 'Yaourt' && i.image.includes('arasaac')));
  const lu = appel({ action: 'lirePhoto', id: r1.photoId });
  assert.strictEqual(lu.data, photo);
  assert.throws(() => { const r = appel({ action: 'photo', data: 'javascript:alert(1)' }); if (!r.ok) throw new Error(); });
  const r3 = appel({ action: 'catalogue', item: Object.assign({}, the, { actif: false }) });
  assert.strictEqual(r3.catalogue.find(i => i.id === 'the').actif, false);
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

console.log(`\n${ok} tests réussis`);
