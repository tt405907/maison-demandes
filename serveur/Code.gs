/**
 * Petit serveur de la famille (Google Apps Script, lié à un Google Sheet).
 * - Garde le catalogue d'images et toutes les demandes dans le Sheet.
 * - Envoie les notifications aux iPhones via ntfy.sh (gratuit, sans compte).
 * - Relance les demandes restées sans réponse, et envoie le résumé des courses chaque soir.
 *
 * Installation : voir README.md (étape 1). Après avoir collé ce fichier, lancer une fois « installer ».
 */

const ONGLET_CATALOGUE = 'Catalogue';
const ONGLET_DEMANDES = 'Demandes';
const ONGLET_REGLAGES = 'Reglages';
const ONGLET_ARCHIVE = 'Archive';

const COLONNES_CATALOGUE = ['id', 'type', 'cat', 'emoji', 'fr', 'en', 'urgent', 'actif'];
const COLONNES_DEMANDES = ['id', 'date', 'type', 'element', 'emoji', 'fr', 'en', 'urgent', 'statut', 'par', 'maj', 'relances'];

const REGLAGES_DEFAUT = [
  ['NOM', 'Il', 'Prénom affiché dans les notifications (ex. : John)'],
  ['LANGUE_NOTIFICATIONS', 'fr', 'fr ou en'],
  ['RELANCE_MINUTES', 10, 'Relancer une demande sans réponse après ce nombre de minutes'],
  ['RELANCES_MAX', 3, 'Nombre maximum de relances par demande'],
  ['HEURE_RESUME', 17, 'Heure du résumé des courses (heure de Paris)'],
  ['LIEN_FAMILLE', '', 'Lien famille (ouvert quand on touche une notification). Facultatif.'],
];

// ---------------------------------------------------------------- Installation

function installer() {
  const ss = SpreadsheetApp.getActive();
  onglet_(ONGLET_CATALOGUE, COLONNES_CATALOGUE);
  onglet_(ONGLET_DEMANDES, COLONNES_DEMANDES);
  onglet_(ONGLET_ARCHIVE, COLONNES_DEMANDES);
  const reglages = onglet_(ONGLET_REGLAGES, ['cle', 'valeur', 'explication']);
  if (reglages.getLastRow() < 2) reglages.getRange(2, 1, REGLAGES_DEFAUT.length, 3).setValues(REGLAGES_DEFAUT);

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CLE')) props.setProperty('CLE', aleatoire_(10));
  if (!props.getProperty('TOPIC')) props.setProperty('TOPIC', 'maison-' + aleatoire_(14));

  ScriptApp.getProjectTriggers().forEach(d => ScriptApp.deleteTrigger(d));
  ScriptApp.newTrigger('relancer').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('resumeDuSoir').timeBased().atHour(Number(reglage_('HEURE_RESUME')) || 17).everyDays(1)
    .inTimezone('Europe/Paris').create();

  ss.setSpreadsheetTimeZone('Europe/Paris');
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

function traiter_(p) {
  const props = PropertiesService.getScriptProperties();
  if (!p.k || p.k !== props.getProperty('CLE')) return { ok: false, erreur: 'cle' };
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    if (p.action === 'demande') nouvelleDemande_(p);
    else if (p.action === 'statut') changerStatut_(p);
    else if (p.action === 'initCatalogue') initCatalogue_(p.items || []);
    return etat_();
  } catch (err) {
    return { ok: false, erreur: String(err) };
  } finally {
    verrou.releaseLock();
  }
}

function etat_() {
  const demandes = lire_(ONGLET_DEMANDES).map(d => Object.assign(d, {
    date: iso_(d.date), maj: iso_(d.maj), urgent: vrai_(d.urgent),
  }));
  const ouvertes = demandes.filter(d => d.statut === 'nouveau' || d.statut === 'vu');
  const fermees = demandes.filter(d => d.statut === 'fait' || d.statut === 'annule')
    .sort((a, b) => (b.maj || '').localeCompare(a.maj || '')).slice(0, 40);
  return {
    ok: true,
    nom: reglage_('NOM'),
    topic: PropertiesService.getScriptProperties().getProperty('TOPIC'),
    catalogue: lire_(ONGLET_CATALOGUE).filter(i => i.id).map(i => Object.assign(i, { urgent: vrai_(i.urgent), actif: i.actif === '' ? true : vrai_(i.actif) })),
    demandes: ouvertes.concat(fermees).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
  };
}

// ---------------------------------------------------------------- Actions

function nouvelleDemande_(p) {
  const feuille = SpreadsheetApp.getActive().getSheetByName(ONGLET_DEMANDES);
  const demandes = lire_(ONGLET_DEMANDES);
  if (demandes.some(d => d.id === p.id)) return; // déjà reçue (renvoi après une coupure réseau)
  const item = lire_(ONGLET_CATALOGUE).find(i => i.id === p.element);
  if (!item) return;
  // Un même produit n'apparaît qu'une fois dans la liste de courses / pour plus tard.
  if (item.type !== 'maintenant' && demandes.some(d => d.element === item.id && (d.statut === 'nouveau' || d.statut === 'vu'))) return;

  const maintenant = new Date();
  const urgent = vrai_(item.urgent);
  feuille.appendRow([p.id, maintenant, item.type, item.id, item.emoji, item.fr, item.en, urgent, 'nouveau', '', maintenant, 0]);

  const nom = reglage_('NOM');
  const l = libelle_(item);
  if (item.type === 'maintenant') {
    envoyer_({ titre: (urgent ? '🚨 ' : '') + nom, message: item.emoji + ' ' + l, priorite: urgent ? 5 : 4 });
  } else if (item.type === 'courses') {
    envoyer_({ titre: texte_('🛒 Ajouté aux courses', '🛒 Added to shopping'), message: item.emoji + ' ' + l, priorite: 2 });
  } else {
    envoyer_({ titre: texte_('⭐ Pour plus tard', '⭐ For later'), message: item.emoji + ' ' + l, priorite: 2 });
  }
}

function changerStatut_(p) {
  if (['nouveau', 'vu', 'fait', 'annule'].indexOf(p.statut) < 0) return;
  const feuille = SpreadsheetApp.getActive().getSheetByName(ONGLET_DEMANDES);
  const valeurs = feuille.getDataRange().getValues();
  const col = n => COLONNES_DEMANDES.indexOf(n);
  for (let r = 1; r < valeurs.length; r++) {
    if (valeurs[r][col('id')] !== p.id) continue;
    const ancien = valeurs[r][col('statut')];
    feuille.getRange(r + 1, col('statut') + 1).setValue(p.statut);
    if (p.par) feuille.getRange(r + 1, col('par') + 1).setValue(p.par);
    feuille.getRange(r + 1, col('maj') + 1).setValue(new Date());

    const item = { emoji: valeurs[r][col('emoji')], fr: valeurs[r][col('fr')], en: valeurs[r][col('en')] };
    const type = valeurs[r][col('type')];
    // Prévenir les autres qu'une personne s'en occupe, pour ne pas venir à trois.
    if (type === 'maintenant' && p.statut === 'vu' && ancien === 'nouveau') {
      envoyer_({ titre: texte_('✅ ' + p.par + ' s\'en occupe', '✅ ' + p.par + ' is on it'), message: item.emoji + ' ' + libelle_(item), priorite: 2 });
    }
    if (type === 'maintenant' && p.statut === 'annule' && ancien === 'nouveau') {
      envoyer_({ titre: texte_('↩️ Annulé', '↩️ Cancelled'), message: item.emoji + ' ' + libelle_(item), priorite: 3 });
    }
    return;
  }
}

function initCatalogue_(items) {
  const feuille = SpreadsheetApp.getActive().getSheetByName(ONGLET_CATALOGUE);
  if (feuille.getLastRow() > 1 || !items.length) return;
  const lignes = items.map(i => [i.id, i.type, i.cat, i.emoji, i.fr, i.en, !!i.urgent, true]);
  feuille.getRange(2, 1, lignes.length, COLONNES_CATALOGUE.length).setValues(lignes);
}

// ---------------------------------------------------------------- Tâches automatiques

/** Toutes les 5 minutes : relance une demande « maintenant » restée sans réponse. */
function relancer() {
  const feuille = SpreadsheetApp.getActive().getSheetByName(ONGLET_DEMANDES);
  const valeurs = feuille.getDataRange().getValues();
  const col = n => COLONNES_DEMANDES.indexOf(n);
  const delai = (Number(reglage_('RELANCE_MINUTES')) || 10) * 60000;
  const max = Number(reglage_('RELANCES_MAX')) || 3;
  for (let r = 1; r < valeurs.length; r++) {
    const v = valeurs[r];
    if (v[col('type')] !== 'maintenant' || v[col('statut')] !== 'nouveau') continue;
    const relances = Number(v[col('relances')]) || 0;
    if (relances >= max) continue;
    const derniere = new Date(v[col('date')]).getTime() + delai * (relances + 1);
    if (Date.now() < derniere) continue;
    const urgent = vrai_(v[col('urgent')]);
    envoyer_({
      titre: texte_('⏰ Toujours en attente — ', '⏰ Still waiting — ') + reglage_('NOM'),
      message: v[col('emoji')] + ' ' + libelle_({ fr: v[col('fr')], en: v[col('en')] }),
      priorite: urgent ? 5 : 4,
    });
    feuille.getRange(r + 1, col('relances') + 1).setValue(relances + 1);
  }
}

/** Chaque soir : la liste des courses en attente, pour ne pas l'oublier en rentrant. */
function resumeDuSoir() {
  const courses = lire_(ONGLET_DEMANDES).filter(d => d.type === 'courses' && (d.statut === 'nouveau' || d.statut === 'vu'));
  if (courses.length) {
    envoyer_({
      titre: texte_('🛒 Courses à faire (' + courses.length + ')', '🛒 Shopping to do (' + courses.length + ')'),
      message: courses.map(d => d.emoji + ' ' + libelle_(d)).join('\n'),
      priorite: 3,
    });
  }
  archiver_();
}

/** Déplace dans « Archive » les demandes terminées depuis plus de 30 jours (le Sheet reste rapide). */
function archiver_() {
  const ss = SpreadsheetApp.getActive();
  const feuille = ss.getSheetByName(ONGLET_DEMANDES);
  const valeurs = feuille.getDataRange().getValues();
  const col = n => COLONNES_DEMANDES.indexOf(n);
  const limite = Date.now() - 30 * 86400000;
  const garder = [valeurs[0]], archiver = [];
  for (let r = 1; r < valeurs.length; r++) {
    const v = valeurs[r];
    const fini = v[col('statut')] === 'fait' || v[col('statut')] === 'annule';
    (fini && new Date(v[col('maj')]).getTime() < limite ? archiver : garder).push(v);
  }
  if (!archiver.length) return;
  const archive = ss.getSheetByName(ONGLET_ARCHIVE);
  archive.getRange(archive.getLastRow() + 1, 1, archiver.length, COLONNES_DEMANDES.length).setValues(archiver);
  feuille.clearContents();
  feuille.getRange(1, 1, garder.length, COLONNES_DEMANDES.length).setValues(garder);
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

// ---------------------------------------------------------------- Outils

function onglet_(nom, entetes) {
  const ss = SpreadsheetApp.getActive();
  let f = ss.getSheetByName(nom);
  if (!f) f = ss.insertSheet(nom);
  if (f.getLastRow() === 0) { f.appendRow(entetes); f.setFrozenRows(1); f.getRange(1, 1, 1, entetes.length).setFontWeight('bold'); }
  return f;
}

function lire_(nom) {
  const f = SpreadsheetApp.getActive().getSheetByName(nom);
  if (!f || f.getLastRow() < 2) return [];
  const valeurs = f.getDataRange().getValues();
  const entetes = valeurs.shift();
  return valeurs.map(v => { const o = {}; entetes.forEach((h, i) => { o[h] = v[i]; }); return o; });
}

let cacheReglages_ = null;
function reglage_(cle) {
  if (!cacheReglages_) {
    cacheReglages_ = {};
    REGLAGES_DEFAUT.forEach(r => { cacheReglages_[r[0]] = r[1]; });
    lire_(ONGLET_REGLAGES).forEach(r => { if (r.cle) cacheReglages_[r.cle] = r.valeur; });
  }
  return cacheReglages_[cle];
}

const langueNotif_ = () => (reglage_('LANGUE_NOTIFICATIONS') === 'en' ? 'en' : 'fr');
const texte_ = (fr, en) => (langueNotif_() === 'en' ? en : fr);
const libelle_ = item => (langueNotif_() === 'en' ? (item.en || item.fr) : (item.fr || item.en));
const vrai_ = v => v === true || String(v).toLowerCase() === 'true' || String(v).toLowerCase() === 'vrai' || String(v).toLowerCase() === 'oui';
const iso_ = d => (d instanceof Date ? d.toISOString() : (d ? String(d) : ''));

function repondre_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

function aleatoire_(n) {
  const c = 'abcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < n; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}
