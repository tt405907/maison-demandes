/**
 * Petit serveur de la famille (Google Apps Script, lié à un Google Sheet).
 * - Garde le catalogue d'images, les demandes, les messages, les rappels et les photos dans le Sheet.
 * - Envoie les notifications aux iPhones via ntfy.sh (gratuit, sans compte).
 * - Toutes les 5 minutes : relance les demandes sans réponse et déclenche les rappels.
 * - Chaque soir : résumé des courses + rangement des vieilles demandes.
 *
 * Installation : voir README.md (étape 1). Après avoir collé ce fichier, lancer une fois « installer ».
 * Après une mise à jour de ce fichier : relancer « installer » (rien n'est effacé) puis Déployer → nouvelle version.
 */

const ONGLETS = {
  Catalogue: ['id', 'type', 'cat', 'emoji', 'image', 'fr', 'en', 'urgent', 'actif'],
  Demandes: ['id', 'date', 'type', 'element', 'emoji', 'image', 'fr', 'en', 'urgent', 'statut', 'de', 'par', 'maj', 'relances'],
  Archive: ['id', 'date', 'type', 'element', 'emoji', 'image', 'fr', 'en', 'urgent', 'statut', 'de', 'par', 'maj', 'relances'],
  Messages: ['id', 'date', 'de', 'element', 'emoji', 'image', 'fr', 'en', 'lu', 'lu_le'],
  Rappels: ['id', 'heure', 'jours', 'emoji', 'image', 'fr', 'en', 'actif'],
  Famille: ['prenom', 'statut', 'maj'],
  Photos: ['id', 'data', 'date'],
  Reglages: ['cle', 'valeur', 'explication'],
};

const REGLAGES_DEFAUT = [
  ['NOM', 'Il', 'Prénom affiché dans les notifications (ex. : John)'],
  ['LANGUE_NOTIFICATIONS', 'fr', 'fr ou en'],
  ['RELANCE_MINUTES', 10, 'Relancer une demande sans réponse après ce nombre de minutes'],
  ['RELANCES_MAX', 3, 'Nombre maximum de relances par demande'],
  ['RAPPEL_ALERTE_MINUTES', 20, 'Prévenir la famille si un rappel n\'est pas validé après ce nombre de minutes'],
  ['HEURE_RESUME', 17, 'Heure du résumé des courses (heure de Paris). Relancer « installer » après un changement.'],
  ['LIEN_FAMILLE', '', 'Lien famille (ouvert quand on touche une notification). Facultatif.'],
  ['ID_BONBONNE', 'bonbonne', 'Tuile qui signale une bonbonne vide'],
  ['ID_BONBONNE_COURSES', 'bonbonne-achat', 'Produit ajouté aux courses quand la réserve est basse'],
  ['STOCK_BONBONNES', 2, 'Bonbonnes pleines en réserve (mis à jour par l\'appli)'],
  ['SEUIL_BONBONNES', 1, 'En dessous ou égal à ce nombre, la bonbonne passe dans les courses'],
];

const TYPES = ['maintenant', 'courses', 'envie', 'message'];
const STATUTS = ['nouveau', 'vu', 'fait', 'annule'];
const PRESENCES = ['maison', 'travail', 'courses', 'route', 'dort', 'absent'];
const JOURS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const FUSEAU = 'Europe/Paris';

// ---------------------------------------------------------------- Installation

function installer() {
  Object.keys(ONGLETS).forEach(nom => feuille_(nom));
  const reglages = feuille_('Reglages');
  const existants = lireTable_('Reglages').map(r => r.cle);
  REGLAGES_DEFAUT.filter(r => existants.indexOf(r[0]) < 0).forEach(r => reglages.appendRow(r));

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CLE')) props.setProperty('CLE', aleatoire_(10));
  if (!props.getProperty('TOPIC')) props.setProperty('TOPIC', 'maison-' + aleatoire_(14));

  ScriptApp.getProjectTriggers().forEach(d => ScriptApp.deleteTrigger(d));
  ScriptApp.newTrigger('tacheReguliere').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('resumeDuSoir').timeBased().atHour(Number(reglage_('HEURE_RESUME')) || 17).everyDays(1).inTimezone(FUSEAU).create();

  SpreadsheetApp.getActive().setSpreadsheetTimeZone(FUSEAU);
  Logger.log('CLÉ (à coller dans l\'appli) : ' + props.getProperty('CLE'));
  Logger.log('CANAL ntfy (à mettre dans l\'appli ntfy des iPhones) : ' + props.getProperty('TOPIC'));
}

/** Pour changer de clé (si un lien a été partagé par erreur) : lancer cette fonction puis renvoyer les liens. */
function changerCle() {
  PropertiesService.getScriptProperties().setProperty('CLE', aleatoire_(10));
  Logger.log('Nouvelle CLÉ : ' + PropertiesService.getScriptProperties().getProperty('CLE'));
}

// ---------------------------------------------------------------- Point d'entrée web

function doGet(e) { return repondre_(traiter_(e.parameter || {})); }

function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) { return repondre_({ ok: false, erreur: 'json' }); }
  return repondre_(traiter_(p));
}

const ACTIONS = {
  etat: () => null,
  demande: p => nouvelleDemande_(p),
  photoLibre: p => photoLibre_(p),
  statut: p => changerStatut_(p),
  initCatalogue: p => initCatalogue_(p.items || []),
  catalogue: p => enregistrerCatalogue_(p.item || {}),
  photo: p => ({ photoId: enregistrerPhoto_(p.data) }),
  message: p => envoyerMessage_(p),
  lu: p => messageLu_(p),
  rappel: p => enregistrerRappel_(p.item || {}),
  supprimerRappel: p => supprimerRappel_(p.id),
  presence: p => presence_(p),
  stock: p => changerStock_(p),
};

function traiter_(p) {
  const props = PropertiesService.getScriptProperties();
  if (!p.k || p.k !== props.getProperty('CLE')) return { ok: false, erreur: 'cle' };
  if (p.action === 'lirePhoto') return lirePhoto_(p.id); // lecture seule, pas besoin du verrou
  if (!ACTIONS[p.action]) return { ok: false, erreur: 'action inconnue' };
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    const extra = ACTIONS[p.action](p);
    return Object.assign(etat_(), extra || {});
  } catch (err) {
    return { ok: false, erreur: String(err) };
  } finally {
    verrou.releaseLock();
  }
}

function etat_() {
  const demandes = lireTable_('Demandes').map(d => ({
    id: String(d.id), date: iso_(d.date), type: d.type, element: String(d.element), emoji: d.emoji, image: d.image || '',
    fr: d.fr, en: d.en, urgent: vrai_(d.urgent), statut: d.statut, de: d.de || '', par: d.par || '', maj: iso_(d.maj),
  }));
  const ouvertes = demandes.filter(d => d.statut === 'nouveau' || d.statut === 'vu');
  const fermees = demandes.filter(d => d.statut === 'fait' || d.statut === 'annule')
    .sort((a, b) => (b.maj || '').localeCompare(a.maj || '')).slice(0, 40);
  const limiteMessages = Date.now() - 2 * 86400000;
  return {
    ok: true,
    nom: reglage_('NOM'),
    topic: PropertiesService.getScriptProperties().getProperty('TOPIC'),
    stock: Number(reglage_('STOCK_BONBONNES')) || 0,
    catalogue: lireTable_('Catalogue').filter(i => i.id).map(i => ({
      id: String(i.id), type: i.type, cat: i.cat, emoji: i.emoji, image: i.image || '', fr: i.fr, en: i.en,
      urgent: vrai_(i.urgent), actif: i.actif === '' ? true : vrai_(i.actif),
    })),
    demandes: ouvertes.concat(fermees).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    messages: lireTable_('Messages').map(m => ({
      id: String(m.id), date: iso_(m.date), de: m.de, emoji: m.emoji, image: m.image || '', fr: m.fr, en: m.en, lu: vrai_(m.lu),
    })).filter(m => new Date(m.date).getTime() > limiteMessages).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20),
    rappels: lireTable_('Rappels').filter(r => r.id).map(r => ({
      id: String(r.id), heure: heure_(r.heure), jours: String(r.jours || 'tous'), emoji: r.emoji, image: r.image || '',
      fr: r.fr, en: r.en, actif: r.actif === '' ? true : vrai_(r.actif),
    })).sort((a, b) => a.heure.localeCompare(b.heure)),
    famille: lireTable_('Famille').filter(f => f.prenom).map(f => ({ prenom: f.prenom, statut: f.statut, maj: iso_(f.maj) })),
  };
}

// ---------------------------------------------------------------- Demandes

function nouvelleDemande_(p) {
  const demandes = lireTable_('Demandes');
  if (!p.id || demandes.some(d => String(d.id) === String(p.id))) return; // déjà reçue (renvoi après une coupure réseau)
  const item = lireTable_('Catalogue').find(i => String(i.id) === String(p.element));
  if (!item || item.type === 'message') return;
  // Un même produit n'apparaît qu'une fois dans la liste de courses / pour plus tard.
  if (item.type !== 'maintenant' && demandes.some(d => String(d.element) === String(item.id) && (d.statut === 'nouveau' || d.statut === 'vu'))) return;

  const de = texteCourt_(p.de, 30);
  const urgent = vrai_(item.urgent);
  ajouterDemande_({ id: p.id, type: item.type, element: item.id, emoji: item.emoji, image: item.image, fr: item.fr, en: item.en, urgent: urgent, de: de });

  const l = item.emoji + ' ' + libelle_(item);
  if (item.type === 'maintenant') {
    envoyer_({ titre: (urgent ? '🚨 ' : '') + reglage_('NOM'), message: l, priorite: urgent ? 5 : 4 });
  } else if (!de) {
    envoyer_({ titre: item.type === 'courses' ? texte_('🛒 Ajouté aux courses', '🛒 Added to shopping') : texte_('⭐ Pour plus tard', '⭐ For later'), message: l, priorite: 2 });
  }

  if (String(item.id) === String(reglage_('ID_BONBONNE'))) bonbonneUtilisee_();
}

function ajouterDemande_(d) {
  const maintenant = new Date();
  ajouter_('Demandes', Object.assign({ date: maintenant, maj: maintenant, statut: 'nouveau', urgent: false, de: '', par: '', relances: 0, image: '' }, d));
}

/** Une bonbonne vide = une bonbonne de la réserve va être utilisée. Réserve basse → courses. */
function bonbonneUtilisee_() {
  const stock = Math.max(0, (Number(reglage_('STOCK_BONBONNES')) || 0) - 1);
  ecrireReglage_('STOCK_BONBONNES', stock);
  if (stock > (Number(reglage_('SEUIL_BONBONNES')) || 0)) return;
  const idAchat = String(reglage_('ID_BONBONNE_COURSES'));
  const achat = lireTable_('Catalogue').find(i => String(i.id) === idAchat);
  const dejaDansLaListe = lireTable_('Demandes').some(d => String(d.element) === idAchat && (d.statut === 'nouveau' || d.statut === 'vu'));
  if (!achat || dejaDansLaListe) return;
  ajouterDemande_({ id: 'auto-' + aleatoire_(8), type: 'courses', element: achat.id, emoji: achat.emoji, image: achat.image, fr: achat.fr, en: achat.en, de: 'auto' });
  envoyer_({
    titre: texte_('🚰 Réserve de bonbonnes basse', '🚰 Water bottles running low'),
    message: texte_('Plus que ' + stock + ' en réserve : ajouté aux courses.', 'Only ' + stock + ' left: added to shopping.'),
    priorite: 3,
  });
}

function photoLibre_(p) {
  if (!p.id || lireTable_('Demandes').some(d => String(d.id) === String(p.id))) return;
  const photoId = enregistrerPhoto_(p.data);
  ajouterDemande_({ id: p.id, type: 'envie', element: 'photo', emoji: '📷', image: photoId, fr: 'Photo', en: 'Photo' });
  envoyer_({ titre: texte_('📷 Nouvelle envie en photo', '📷 New photo wish'), message: texte_('À voir dans l\'appli Famille', 'See the Family app'), priorite: 3 });
}

function changerStatut_(p) {
  if (STATUTS.indexOf(p.statut) < 0) return;
  const d = lireTable_('Demandes').find(x => String(x.id) === String(p.id));
  if (!d) return;
  const modif = { statut: p.statut, maj: new Date() };
  if (p.par) modif.par = texteCourt_(p.par, 30);
  modifier_('Demandes', d._ligne, modif);

  const l = d.emoji + ' ' + libelle_(d);
  // Prévenir les autres qu'une personne s'en occupe, pour ne pas venir à trois.
  if (d.type === 'maintenant' && p.statut === 'vu' && d.statut === 'nouveau') {
    envoyer_({ titre: texte_('✅ ' + p.par + ' s\'en occupe', '✅ ' + p.par + ' is on it'), message: l, priorite: 2 });
  }
  if (d.type === 'maintenant' && p.statut === 'annule' && d.statut === 'nouveau') {
    envoyer_({ titre: texte_('↩️ Annulé', '↩️ Cancelled'), message: l, priorite: 3 });
  }
}

// ---------------------------------------------------------------- Catalogue et photos

function initCatalogue_(items) {
  if (lireTable_('Catalogue').length || !items.length) return;
  // Une seule écriture pour tout le catalogue : ligne par ligne, le premier démarrage était trop lent.
  const entetes = entetes_('Catalogue');
  const lignes = items.filter(i => TYPES.indexOf(i.type) >= 0).map(i => {
    const o = {
      id: String(i.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40), type: i.type, cat: texteCourt_(i.cat, 30),
      emoji: texteCourt_(i.emoji, 16), image: imageValide_(i.image), fr: texteCourt_(i.fr, 80), en: texteCourt_(i.en, 80),
      urgent: !!i.urgent, actif: i.actif !== false,
    };
    return entetes.map(c => (o[c] === undefined ? '' : o[c]));
  }).filter(l => l[entetes.indexOf('id')]);
  feuille_('Catalogue').getRange(2, 1, lignes.length, entetes.length).setValues(lignes);
}

function enregistrerCatalogue_(i) {
  const id = String(i.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || ('i' + aleatoire_(8));
  if (TYPES.indexOf(i.type) < 0) throw new Error('type');
  const ligne = {
    id: id, type: i.type, cat: texteCourt_(i.cat, 30), emoji: texteCourt_(i.emoji, 16), image: imageValide_(i.image),
    fr: texteCourt_(i.fr, 80), en: texteCourt_(i.en, 80), urgent: !!i.urgent, actif: i.actif !== false,
  };
  const existant = lireTable_('Catalogue').find(x => String(x.id) === id);
  if (existant) modifier_('Catalogue', existant._ligne, ligne);
  else ajouter_('Catalogue', ligne);
}

/** Photo prise avec l'appli : stockée directement dans le Sheet (image réduite, moins de 50 000 caractères). */
function enregistrerPhoto_(data) {
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(data || '')) || data.length > 49000) throw new Error('photo');
  const id = 'p_' + aleatoire_(12);
  ajouter_('Photos', { id: id, data: data, date: new Date() });
  return id;
}

function lirePhoto_(id) {
  const photo = lireTable_('Photos').find(x => String(x.id) === String(id));
  return photo ? { ok: true, id: String(id), data: photo.data } : { ok: false, erreur: 'photo introuvable' };
}

function imageValide_(image) {
  const s = String(image || '').trim();
  if (/^p_[a-z0-9]+$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s)) return s;
  return '';
}

// ---------------------------------------------------------------- Messages de la famille vers lui

function envoyerMessage_(p) {
  if (!p.id || lireTable_('Messages').some(m => String(m.id) === String(p.id))) return;
  const item = lireTable_('Catalogue').find(i => String(i.id) === String(p.element) && i.type === 'message');
  if (!item) return;
  ajouter_('Messages', { id: p.id, date: new Date(), de: texteCourt_(p.de, 30), element: item.id, emoji: item.emoji, image: item.image, fr: item.fr, en: item.en, lu: false });
}

function messageLu_(p) {
  const m = lireTable_('Messages').find(x => String(x.id) === String(p.id));
  if (!m || vrai_(m.lu)) return;
  modifier_('Messages', m._ligne, { lu: true, lu_le: new Date() });
  envoyer_({ titre: texte_('👍 ' + reglage_('NOM') + ' a vu ton message', '👍 ' + reglage_('NOM') + ' saw your message'),
    message: (m.de ? m.de + ' : ' : '') + m.emoji + ' ' + libelle_(m), priorite: 2 });
}

// ---------------------------------------------------------------- Rappels (médicaments, rendez-vous…)

function enregistrerRappel_(r) {
  const heure = heure_(r.heure);
  if (!/^\d{2}:\d{2}$/.test(heure)) throw new Error('heure');
  const jours = String(r.jours || 'tous').split(',').map(j => j.trim()).filter(j => JOURS.indexOf(j) >= 0);
  const ligne = {
    id: /^r[a-z0-9]+$/.test(String(r.id || '')) ? r.id : 'r' + aleatoire_(8),
    heure: heure, jours: jours.length && jours.length < 7 ? jours.join(',') : 'tous',
    emoji: texteCourt_(r.emoji, 16), image: imageValide_(r.image), fr: texteCourt_(r.fr, 80), en: texteCourt_(r.en, 80), actif: r.actif !== false,
  };
  const existant = lireTable_('Rappels').find(x => String(x.id) === String(ligne.id));
  if (existant) modifier_('Rappels', existant._ligne, ligne);
  else ajouter_('Rappels', ligne);
}

function supprimerRappel_(id) {
  const r = lireTable_('Rappels').find(x => String(x.id) === String(id));
  if (r) feuille_('Rappels').deleteRow(r._ligne);
}

/** Crée la demande « rappel » du jour à l'heure prévue (au plus 2 h après, sinon on laisse passer). */
function verifierRappels_() {
  const maintenant = new Date();
  const jour = JOURS[Number(Utilities.formatDate(maintenant, FUSEAU, 'u')) - 1];
  const date = Utilities.formatDate(maintenant, FUSEAU, 'yyyyMMdd');
  const minutes = minutes_(Utilities.formatDate(maintenant, FUSEAU, 'HH:mm'));
  const existantes = lireTable_('Demandes').map(d => String(d.id));
  lireTable_('Rappels').forEach(r => {
    if (!r.id || (r.actif !== '' && !vrai_(r.actif))) return;
    const jours = String(r.jours || 'tous');
    if (jours !== 'tous' && jours.split(',').map(j => j.trim()).indexOf(jour) < 0) return;
    const ecart = minutes - minutes_(heure_(r.heure));
    if (ecart < 0 || ecart >= 120) return;
    const id = 'r-' + r.id + '-' + date;
    if (existantes.indexOf(id) >= 0) return;
    ajouterDemande_({ id: id, type: 'rappel', element: r.id, emoji: r.emoji, image: r.image, fr: r.fr, en: r.en });
  });
}

// ---------------------------------------------------------------- Présence et réserve

function presence_(p) {
  const prenom = texteCourt_(p.prenom, 30);
  if (!prenom || PRESENCES.indexOf(p.statut) < 0) return;
  const existant = lireTable_('Famille').find(f => String(f.prenom).toLowerCase() === prenom.toLowerCase());
  if (existant) modifier_('Famille', existant._ligne, { statut: p.statut, maj: new Date() });
  else ajouter_('Famille', { prenom: prenom, statut: p.statut, maj: new Date() });
}

function changerStock_(p) {
  const n = p.valeur !== undefined ? Number(p.valeur) : (Number(reglage_('STOCK_BONBONNES')) || 0) + Number(p.delta || 0);
  if (!isFinite(n)) return;
  ecrireReglage_('STOCK_BONBONNES', Math.max(0, Math.min(99, Math.round(n))));
}

// ---------------------------------------------------------------- Tâches automatiques

/** Toutes les 5 minutes. */
function tacheReguliere() {
  verifierRappels_();
  const delai = (Number(reglage_('RELANCE_MINUTES')) || 10) * 60000;
  const max = Number(reglage_('RELANCES_MAX')) || 3;
  const delaiRappel = (Number(reglage_('RAPPEL_ALERTE_MINUTES')) || 20) * 60000;
  lireTable_('Demandes').forEach(d => {
    if (d.statut !== 'nouveau') return;
    const relances = Number(d.relances) || 0;
    const age = Date.now() - new Date(d.date).getTime();
    const l = d.emoji + ' ' + libelle_(d);
    if (d.type === 'maintenant' && relances < max && age >= delai * (relances + 1)) {
      envoyer_({ titre: texte_('⏰ Toujours en attente — ', '⏰ Still waiting — ') + reglage_('NOM'), message: l, priorite: vrai_(d.urgent) ? 5 : 4 });
      modifier_('Demandes', d._ligne, { relances: relances + 1 });
    }
    if (d.type === 'rappel' && relances === 0 && age >= delaiRappel) {
      envoyer_({ titre: texte_('⏰ Rappel pas encore fait', '⏰ Reminder not done yet'), message: l, priorite: 4 });
      modifier_('Demandes', d._ligne, { relances: 1 });
    }
  });
}

/** Chaque soir : la liste des courses en attente, pour ne pas l'oublier en rentrant. */
function resumeDuSoir() {
  const courses = lireTable_('Demandes').filter(d => d.type === 'courses' && (d.statut === 'nouveau' || d.statut === 'vu'));
  if (courses.length) {
    envoyer_({
      titre: texte_('🛒 Courses à faire (' + courses.length + ')', '🛒 Shopping to do (' + courses.length + ')'),
      message: courses.map(d => d.emoji + ' ' + libelle_(d)).join('\n'),
      priorite: 3,
    });
  }
  archiver_();
}

/** Range les demandes terminées depuis plus de 30 jours (et les rappels oubliés) ; efface les vieux messages. */
function archiver_() {
  const limite = Date.now() - 30 * 86400000;
  const hier = Date.now() - 86400000;
  const demandes = feuille_('Demandes');
  const valeurs = demandes.getDataRange().getValues();
  const entetes = valeurs[0];
  const col = n => entetes.indexOf(n);
  const garder = [entetes], archiver = [];
  for (let r = 1; r < valeurs.length; r++) {
    const v = valeurs[r];
    const fini = v[col('statut')] === 'fait' || v[col('statut')] === 'annule';
    const vieux = new Date(v[col('maj')]).getTime() < limite;
    const rappelOublie = v[col('type')] === 'rappel' && new Date(v[col('date')]).getTime() < hier;
    ((fini && vieux) || rappelOublie ? archiver : garder).push(v);
  }
  if (archiver.length) {
    const archive = feuille_('Archive');
    archive.getRange(archive.getLastRow() + 1, 1, archiver.length, entetes.length).setValues(archiver);
    demandes.clearContents();
    demandes.getRange(1, 1, garder.length, entetes.length).setValues(garder);
  }
  const messages = lireTable_('Messages').filter(m => new Date(m.date).getTime() < limite).map(m => m._ligne).sort((a, b) => b - a);
  messages.forEach(l => feuille_('Messages').deleteRow(l));
}

// ---------------------------------------------------------------- Notifications (ntfy.sh)

function envoyer_(n) {
  const corps = {
    topic: PropertiesService.getScriptProperties().getProperty('TOPIC'),
    title: n.titre,
    message: n.message,
    priority: n.priorite || 3,
  };
  const lien = reglage_('LIEN_FAMILLE');
  if (lien) corps.click = lien;
  try {
    UrlFetchApp.fetch('https://ntfy.sh/', { method: 'post', contentType: 'application/json', payload: JSON.stringify(corps), muteHttpExceptions: true });
  } catch (err) {
    console.error('ntfy : ' + err);
  }
}

/** À lancer à la main depuis l'éditeur pour vérifier que les iPhones reçoivent bien. */
function testerNotification() {
  envoyer_({ titre: 'Test', message: '👋 ' + texte_('Les notifications marchent !', 'Notifications work!'), priorite: 4 });
}

// ---------------------------------------------------------------- Outils Sheet

function feuille_(nom) {
  const ss = SpreadsheetApp.getActive();
  let f = ss.getSheetByName(nom);
  if (!f) f = ss.insertSheet(nom);
  if (f.getLastRow() === 0) {
    const entetes = ONGLETS[nom];
    f.appendRow(entetes);
    f.setFrozenRows(1);
    f.getRange(1, 1, 1, entetes.length).setFontWeight('bold');
    // Heures et jours en texte brut, sinon Google les transforme en dates / nombres.
    if (nom === 'Rappels') f.getRange(1, 2, 1000, 2).setNumberFormat('@');
  }
  return f;
}

function lireTable_(nom) {
  const f = feuille_(nom);
  if (f.getLastRow() < 2) return [];
  const valeurs = f.getDataRange().getValues();
  const entetes = valeurs.shift();
  return valeurs.map((v, i) => {
    const o = { _ligne: i + 2 };
    entetes.forEach((h, j) => { o[h] = v[j]; });
    return o;
  });
}

function entetes_(nom) {
  const f = feuille_(nom);
  return f.getRange(1, 1, 1, f.getLastColumn()).getValues()[0];
}

function ajouter_(nom, o) {
  feuille_(nom).appendRow(entetes_(nom).map(c => (o[c] === undefined || o[c] === null ? '' : o[c])));
}

function modifier_(nom, ligne, o) {
  const f = feuille_(nom);
  const entetes = entetes_(nom);
  Object.keys(o).forEach(c => {
    const i = entetes.indexOf(c);
    if (i >= 0) f.getRange(ligne, i + 1).setValue(o[c]);
  });
}

let cacheReglages_ = null;
function reglage_(cle) {
  if (!cacheReglages_) {
    cacheReglages_ = {};
    REGLAGES_DEFAUT.forEach(r => { cacheReglages_[r[0]] = r[1]; });
    lireTable_('Reglages').forEach(r => { if (r.cle && r.valeur !== '') cacheReglages_[r.cle] = r.valeur; });
  }
  return cacheReglages_[cle];
}

function ecrireReglage_(cle, valeur) {
  const r = lireTable_('Reglages').find(x => x.cle === cle);
  if (r) modifier_('Reglages', r._ligne, { valeur: valeur });
  else ajouter_('Reglages', { cle: cle, valeur: valeur, explication: '' });
  cacheReglages_ = null;
}

// ---------------------------------------------------------------- Petits outils

const langueNotif_ = () => (reglage_('LANGUE_NOTIFICATIONS') === 'en' ? 'en' : 'fr');
const texte_ = (fr, en) => (langueNotif_() === 'en' ? en : fr);
const libelle_ = item => (langueNotif_() === 'en' ? (item.en || item.fr) : (item.fr || item.en));
const vrai_ = v => v === true || ['true', 'vrai', 'oui'].indexOf(String(v).toLowerCase()) >= 0;
const iso_ = d => (d instanceof Date ? d.toISOString() : (d ? String(d) : ''));
const texteCourt_ = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const minutes_ = hm => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

function heure_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, FUSEAU, 'HH:mm');
  const m = String(v || '').match(/^(\d{1,2})[:h](\d{2})/);
  return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}

function repondre_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

function aleatoire_(n) {
  const c = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < n; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}
