/**
 * Petit serveur de la famille (Google Apps Script, lié à un Google Sheet).
 * - Garde le catalogue d'images, les demandes, les messages, les rappels et les photos dans le Sheet.
 * - Envoie les notifications aux iPhones de la famille par Firebase (appli famille installée sur l'écran d'accueil).
 * - Chaque minute : envoie les courses regroupées, relance les demandes sans réponse et déclenche les rappels.
 * - Chaque soir : résumé des courses + rangement des vieilles demandes.
 *
 * Installation : voir README.md (étape 1). Après avoir collé ce fichier, lancer une fois « installer ».
 * Après une mise à jour de ce fichier : relancer « installer » (rien n'est effacé) puis Déployer → nouvelle version.
 */

const ONGLETS = {
  Catalogue: ['id', 'type', 'cat', 'emoji', 'image', 'fr', 'en', 'urgent', 'actif', 'groupe'],
  Demandes: ['id', 'date', 'type', 'element', 'emoji', 'image', 'fr', 'en', 'urgent', 'statut', 'de', 'par', 'maj', 'relances'],
  Archive: ['id', 'date', 'type', 'element', 'emoji', 'image', 'fr', 'en', 'urgent', 'statut', 'de', 'par', 'maj', 'relances'],
  Messages: ['id', 'date', 'de', 'element', 'emoji', 'image', 'fr', 'en', 'lu', 'lu_le'],
  Rappels: ['id', 'heure', 'jours', 'emoji', 'image', 'fr', 'en', 'actif'],
  Famille: ['prenom', 'statut', 'maj'],
  Photos: ['id', 'data', 'date'],
  Abonnes: ['jeton', 'prenom', 'appareil', 'date'],
  Comptes: ['prenom', 'code', 'sel', 'date', 'essais', 'bloque'],
  Sessions: ['jeton', 'prenom', 'appareil', 'date'],
  Reglages: ['cle', 'valeur', 'explication'],
};

const REGLAGES_DEFAUT = [
  ['NOM', 'Il', 'Prénom affiché dans les notifications (ex. : John)'],
  ['LANGUE_NOTIFICATIONS', 'fr', 'fr ou en'],
  ['RELANCE_MINUTES', 10, 'Relancer une demande sans réponse après ce nombre de minutes'],
  ['RELANCES_MAX', 3, 'Nombre maximum de relances par demande'],
  ['NOTIF_COURSES_MINUTES', 10, 'Courses et « pour plus tard » : une seule notification, ce nombre de minutes après son dernier ajout (rien s\'il a tout retiré entre-temps)'],
  ['RAPPEL_ALERTE_MINUTES', 20, 'Prévenir la famille si un rappel n\'est pas validé après ce nombre de minutes'],
  ['HEURE_RESUME', 17, 'Heure du résumé des courses (heure de Paris). Relancer « installer » après un changement.'],
  ['ID_BONBONNE', 'bonbonne', 'Tuile qui signale une bonbonne vide'],
  ['ID_BONBONNE_COURSES', 'bonbonne-achat', 'Produit ajouté aux courses quand la réserve est basse'],
  ['STOCK_BONBONNES', 2, 'Bonbonnes pleines en réserve (mis à jour par l\'appli)'],
  ['SEUIL_BONBONNES', 1, 'En dessous ou égal à ce nombre, la bonbonne passe dans les courses'],
  ['CATALOGUE_VERSION', 0, 'Version du catalogue de l\'appli déjà reportée dans l\'onglet Catalogue (mis à jour par l\'appli)'],
  ['AGENDA', '','Lien public d\'un calendrier Apple (webcal://…) : ses rendez-vous s\'affichent dans l\'appli. Facultatif.'],
];

const TYPES = ['maintenant', 'courses', 'envie', 'message'];
const STATUTS = ['nouveau', 'vu', 'fait', 'annule'];
const PRESENCES = ['maison', 'travail', 'courses', 'route', 'dort', 'absent'];
const JOURS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
const FUSEAU = 'Europe/Paris';

// ---------------------------------------------------------------- Installation

function installer() {
  Object.keys(ONGLETS).forEach(nom => { feuille_(nom); completerEntetes_(nom); });
  const reglages = feuille_('Reglages');
  const existants = lireTable_('Reglages').map(r => r.cle);
  REGLAGES_DEFAUT.filter(r => existants.indexOf(r[0]) < 0).forEach(r => reglages.appendRow(r));

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('CLE')) props.setProperty('CLE', aleatoire_(10));

  ScriptApp.getProjectTriggers().forEach(d => ScriptApp.deleteTrigger(d));
  ScriptApp.newTrigger('tacheReguliere').timeBased().everyMinutes(1).create();
  ScriptApp.newTrigger('resumeDuSoir').timeBased().atHour(Number(reglage_('HEURE_RESUME')) || 17).everyDays(1).inTimezone(FUSEAU).create();

  SpreadsheetApp.getActive().setSpreadsheetTimeZone(FUSEAU);
  Logger.log('CLÉ (à coller dans l\'appli) : ' + props.getProperty('CLE'));
  if (!props.getProperty('FCM_COMPTE_SERVICE')) Logger.log('Notifications : coller la clé du compte de service Firebase dans la propriété du script FCM_COMPTE_SERVICE (voir README).');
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
  agenda: p => reglerAgenda_(p.lien),
  abonner: p => abonner_(p),
  desabonner: p => desabonner_(p.jeton),
  completerCatalogue: p => completerCatalogue_(p),
  creerCompte: p => creerCompte_(p),
  connexion: p => connexion_(p),
  deconnexion: p => deconnexion_(p.session),
};

function traiter_(p) {
  const props = PropertiesService.getScriptProperties();
  if (!p.k || p.k !== props.getProperty('CLE')) return { ok: false, erreur: 'cle' };
  if (p.action === 'lirePhoto') return lirePhoto_(p.id); // lecture seule, pas besoin du verrou
  if (!ACTIONS[p.action]) return { ok: false, erreur: 'action inconnue' };
  const verrou = LockService.getScriptLock();
  verrou.waitLock(15000);
  try {
    identifier_(p);
    const extra = ACTIONS[p.action](p);
    return Object.assign(etat_(), extra || {});
  } catch (err) {
    return { ok: false, erreur: String(err) };
  } finally {
    verrou.releaseLock();
  }
}

// ---------------------------------------------------------------- Comptes de la famille (prénom + code à 4 chiffres)

const ESSAIS_MAX = 5;
const BLOCAGE_MINUTES = 15;
const ACTIONS_FAMILLE = ['presence', 'message', 'abonner']; // impossibles sans être connecté

// Qui agit : le prénom vient de la session ouverte avec le code, jamais de ce que l'appareil annonce.
// Son iPad n'a pas de session : ses demandes et ses « Done » restent les siens.
function identifier_(p) {
  if (['creerCompte', 'connexion', 'deconnexion'].indexOf(p.action) >= 0) return;
  const session = p.session ? lireTable_('Sessions').find(s => s.jeton === String(p.session)) : null;
  if (p.session && !session) throw new Error('session'); // supprimée dans le Sheet : il faut se reconnecter
  const qui = session ? String(session.prenom) : '';
  if (!qui && (ACTIONS_FAMILLE.indexOf(p.action) >= 0 || (p.action === 'demande' && p.de))) throw new Error('session');
  p.de = qui;
  p.prenom = qui;
  if (p.action === 'statut') p.par = qui || (String(p.par || '') === String(reglage_('NOM')) ? String(p.par) : '');
}

// Deux prénoms qui ne diffèrent que par les majuscules, les accents ou les espaces sont le même compte.
const cleNom_ = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

// Le code n'est jamais gardé en clair : seulement son empreinte, salée (préfixes pour que le Sheet garde du texte).
function empreinte_(sel, code) {
  return 'h' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sel + ':' + code, Utilities.Charset.UTF_8));
}

function creerCompte_(p) {
  const prenom = texteCourt_(p.prenom, 30).replace(/\s+/g, ' ');
  if (!prenom) throw new Error('prenom');
  if (!/^\d{4}$/.test(String(p.code || ''))) throw new Error('code');
  if (lireTable_('Comptes').some(c => cleNom_(c.prenom) === cleNom_(prenom))) throw new Error('prenom pris');
  const sel = 's' + aleatoire_(16);
  ajouter_('Comptes', { prenom: prenom, code: empreinte_(sel, String(p.code)), sel: sel, date: new Date(), essais: 0, bloque: '' });
  return { session: ouvrirSession_(prenom, p.appareil), moi: prenom };
}

// 5 codes faux de suite : le compte est bloqué 15 minutes (sinon on pourrait essayer les 10 000 codes).
function connexion_(p) {
  const c = lireTable_('Comptes').find(x => cleNom_(x.prenom) === cleNom_(p.prenom));
  if (!c) throw new Error('compte inconnu');
  if (c.bloque && new Date(c.bloque).getTime() > Date.now()) throw new Error('bloque');
  if (empreinte_(String(c.sel), String(p.code || '')) !== String(c.code)) {
    const essais = (Number(c.essais) || 0) + 1;
    if (essais >= ESSAIS_MAX) modifier_('Comptes', c._ligne, { essais: 0, bloque: new Date(Date.now() + BLOCAGE_MINUTES * 60000) });
    else modifier_('Comptes', c._ligne, { essais: essais });
    throw new Error(essais >= ESSAIS_MAX ? 'bloque' : 'code faux');
  }
  if (Number(c.essais) || c.bloque) modifier_('Comptes', c._ligne, { essais: 0, bloque: '' });
  return { session: ouvrirSession_(String(c.prenom), p.appareil), moi: String(c.prenom) };
}

function ouvrirSession_(prenom, appareil) {
  const jeton = 'j' + Utilities.getUuid().replace(/-/g, '') + aleatoire_(8);
  ajouter_('Sessions', { jeton: jeton, prenom: prenom, appareil: texteCourt_(appareil, 30), date: new Date() });
  return jeton;
}

function deconnexion_(jeton) {
  const s = lireTable_('Sessions').find(x => x.jeton === String(jeton || ''));
  if (s) feuille_('Sessions').deleteRow(s._ligne);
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
    stock: Number(reglage_('STOCK_BONBONNES')) || 0,
    catalogue: lireTable_('Catalogue').filter(i => i.id).map(i => ({
      id: String(i.id), type: i.type, cat: i.cat, emoji: i.emoji, image: i.image || '', fr: i.fr, en: i.en,
      urgent: vrai_(i.urgent), actif: i.actif === '' ? true : vrai_(i.actif), groupe: String(i.groupe || ''),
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
    agenda: agenda_(),
    agendaLien: !!reglage_('AGENDA'),
    catalogueVersion: Number(reglage_('CATALOGUE_VERSION')) || 0,
    abonnes: lireTable_('Abonnes').filter(a => a.jeton).map(a => ({ prenom: a.prenom, appareil: a.appareil })),
    comptes: lireTable_('Comptes').filter(c => c.prenom).map(c => String(c.prenom)).sort((a, b) => a.localeCompare(b)),
    push: !!PropertiesService.getScriptProperties().getProperty('FCM_COMPTE_SERVICE'),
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

  // Notifications sans emoji : un titre écrit en entier, le texte seul en dessous.
  // Courses et « pour plus tard » : rien tout de suite, une seule notification regroupée plus tard (envoyerCoursesGroupees_),
  // pour qu'un ajout suivi d'un retrait (ou une série de on / off) ne dérange personne.
  if (item.type === 'maintenant') {
    envoyer_({ titre: urgent ? titreNom_('URGENT') : reglage_('NOM'), message: libelle_(item), priorite: urgent ? 5 : 4, tag: 'd-' + p.id });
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
    titre: texte_('Réserve de bonbonnes basse', 'Water bottles running low'),
    message: texte_('Plus que ' + stock + ' en réserve : ajouté aux courses.', 'Only ' + stock + ' left: added to shopping.'),
    priorite: 3,
  });
}

function photoLibre_(p) {
  if (!p.id || lireTable_('Demandes').some(d => String(d.id) === String(p.id))) return;
  const photoId = enregistrerPhoto_(p.data);
  ajouterDemande_({ id: p.id, type: 'envie', element: 'photo', emoji: '📷', image: photoId, fr: 'Photo', en: 'Photo' });
  envoyer_({ titre: titreNom_(texte_('Nouvelle envie en photo', 'New photo wish')), message: texte_('À voir dans l\'appli Famille', 'See the Family app'), priorite: 3 });
}

function changerStatut_(p) {
  if (STATUTS.indexOf(p.statut) < 0) return;
  const d = lireTable_('Demandes').find(x => String(x.id) === String(p.id));
  if (!d) return;
  const modif = { statut: p.statut, maj: new Date() };
  if (p.par) modif.par = texteCourt_(p.par, 30);
  modifier_('Demandes', d._ligne, modif);

  const l = libelle_(d);
  // Prévenir les autres qu'une personne s'en occupe, pour ne pas venir à trois.
  if (d.type === 'maintenant' && p.statut === 'vu' && d.statut === 'nouveau' && p.par) {
    envoyer_({ titre: texte_(p.par + ' s\'en occupe', p.par + ' is on it'), message: l, priorite: 2, sauf: p.par });
  }
  // Même étiquette que la demande : sur l'iPhone, « Annulé » remplace la notification au lieu de s'empiler.
  if (d.type === 'maintenant' && p.statut === 'annule' && d.statut === 'nouveau') {
    envoyer_({ titre: titreNom_(texte_('Annulé', 'Cancelled')), message: l, priorite: 3, tag: 'd-' + d.id });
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
      urgent: !!i.urgent, actif: i.actif !== false, groupe: texteCourt_(i.groupe, 30),
    };
    return entetes.map(c => (o[c] === undefined ? '' : o[c]));
  }).filter(l => l[entetes.indexOf('id')]);
  feuille_('Catalogue').getRange(2, 1, lignes.length, entetes.length).setValues(lignes);
}

// Met le catalogue du Sheet à niveau avec celui de l'appli (une fois par version de catalogue), sans rien écraser :
// produits manquants ajoutés, groupe et photo remplis seulement s'ils sont vides, noms et groupes corrigés seulement s'ils n'ont
// pas été changés, anciennes tuiles remplacées par un groupe cachées (seulement si la famille ne leur a pas mis de photo).
function completerCatalogue_(p) {
  const version = Number(p.version) || 0;
  if (!version || version <= (Number(reglage_('CATALOGUE_VERSION')) || 0)) return;
  completerEntetes_('Catalogue');
  const existants = {};
  lireTable_('Catalogue').forEach(i => { if (i.id) existants[String(i.id)] = i; });
  const entetes = entetes_('Catalogue');
  const nouvelles = [];
  (p.items || []).filter(i => i.type === 'courses' && i.id).forEach(i => {
    const e = existants[String(i.id)];
    if (!e) {
      const o = { id: String(i.id).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40), type: i.type, cat: texteCourt_(i.cat, 30),
        emoji: texteCourt_(i.emoji, 16), image: imageValide_(i.image), fr: texteCourt_(i.fr, 80), en: texteCourt_(i.en, 80),
        urgent: false, actif: true, groupe: texteCourt_(i.groupe, 30) };
      if (o.id) nouvelles.push(entetes.map(c => (o[c] === undefined ? '' : o[c])));
      return;
    }
    const modif = {};
    if (i.groupe && !e.groupe) modif.groupe = texteCourt_(i.groupe, 30);
    if (i.image && !e.image) modif.image = imageValide_(i.image);
    // Corrections voulues par l'appli (nouveau nom, autre groupe) : seulement si la case a encore l'ancienne valeur de l'appli,
    // pour ne jamais écraser ce que la famille a changé à la main.
    const correction = (p.corrections || []).find(c => String(c.id) === String(i.id));
    if (correction) Object.keys(correction.avant || {}).forEach(champ => {
      if (['fr', 'en', 'groupe'].indexOf(champ) < 0 || correction.apres[champ] === undefined) return;
      if (String(e[champ] || '') === String(correction.avant[champ] || '')) modif[champ] = texteCourt_(correction.apres[champ], champ === 'groupe' ? 30 : 80);
    });
    if (Object.keys(modif).length) modifier_('Catalogue', e._ligne, modif);
  });
  if (nouvelles.length) {
    const f = feuille_('Catalogue');
    f.getRange(f.getLastRow() + 1, 1, nouvelles.length, entetes.length).setValues(nouvelles);
  }
  (p.remplaces || []).forEach(id => {
    const e = existants[String(id)];
    if (e && !e.image && (e.actif === '' || vrai_(e.actif))) modifier_('Catalogue', e._ligne, { actif: false });
  });
  ecrireReglage_('CATALOGUE_VERSION', version);
}

// Ajoute à droite les colonnes apparues depuis la création du Sheet (ex. : « groupe » dans Catalogue).
function completerEntetes_(nom) {
  const f = feuille_(nom);
  const presentes = entetes_(nom);
  const manquantes = ONGLETS[nom].filter(c => presentes.indexOf(c) < 0);
  if (manquantes.length) f.getRange(1, presentes.length + 1, 1, manquantes.length).setValues([manquantes]).setFontWeight('bold');
}

function enregistrerCatalogue_(i) {
  const id = String(i.id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40) || ('i' + aleatoire_(8));
  if (TYPES.indexOf(i.type) < 0) throw new Error('type');
  const ligne = {
    id: id, type: i.type, cat: texteCourt_(i.cat, 30), emoji: texteCourt_(i.emoji, 16), image: imageValide_(i.image),
    fr: texteCourt_(i.fr, 80), en: texteCourt_(i.en, 80), urgent: !!i.urgent, actif: i.actif !== false,
  };
  if (i.groupe !== undefined) ligne.groupe = texteCourt_(i.groupe, 30); // l'éditeur d'images ne l'envoie pas : on garde l'existant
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
  if (/^p_[a-z0-9]+$/.test(s) || /^https:\/\/[^\s"'<>]+$/.test(s) || /^images\/[a-z0-9-]+\.(jpg|png|webp)$/.test(s)) return s;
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
  envoyer_({ titre: texte_(reglage_('NOM') + ' a vu ton message', reglage_('NOM') + ' saw your message'),
    message: (m.de ? m.de + ' : ' : '') + libelle_(m), priorite: 2 });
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

/** Chaque minute. */
function tacheReguliere() {
  verifierRappels_();
  envoyerCoursesGroupees_();
  const delai = (Number(reglage_('RELANCE_MINUTES')) || 10) * 60000;
  const max = Number(reglage_('RELANCES_MAX')) || 3;
  const delaiRappel = (Number(reglage_('RAPPEL_ALERTE_MINUTES')) || 20) * 60000;
  lireTable_('Demandes').forEach(d => {
    if (d.statut !== 'nouveau') return;
    const relances = Number(d.relances) || 0;
    const age = Date.now() - new Date(d.date).getTime();
    const l = libelle_(d);
    if (d.type === 'maintenant' && relances < max && age >= delai * (relances + 1)) {
      envoyer_({ titre: titreNom_(texte_('Toujours en attente', 'Still waiting')), message: l, priorite: vrai_(d.urgent) ? 5 : 4, tag: 'd-' + d.id });
      modifier_('Demandes', d._ligne, { relances: relances + 1 });
    }
    if (d.type === 'rappel' && relances === 0 && age >= delaiRappel) {
      envoyer_({ titre: titreNom_(texte_('Rappel pas encore fait', 'Reminder not done yet')), message: l, priorite: 4 });
      modifier_('Demandes', d._ligne, { relances: 1 });
    }
  });
}

/**
 * Ce qu'il a ajouté aux courses (ou à « pour plus tard ») part en une seule notification, quand il n'a rien ajouté depuis
 * NOTIF_COURSES_MINUTES. Ce qu'il a retiré entre-temps n'y est plus ; s'il a tout retiré, rien ne part.
 * « relances » sert de marque : 0 = pas encore annoncé, 1 = annoncé. Les ajouts de la famille ne sont jamais annoncés.
 */
function envoyerCoursesGroupees_() {
  const attente = (Number(reglage_('NOTIF_COURSES_MINUTES')) || 10) * 60000;
  const ilYa6h = Date.now() - 6 * 3600000; // les vieilles demandes (d'avant cette version) ne sont pas annoncées d'un coup
  const aAnnoncer = lireTable_('Demandes').filter(d => (d.type === 'courses' || d.type === 'envie') && d.statut === 'nouveau'
    && !d.de && !(Number(d.relances) || 0) && new Date(d.date).getTime() > ilYa6h);
  if (!aAnnoncer.length) return;
  const dernier = Math.max.apply(null, aAnnoncer.map(d => new Date(d.date).getTime()));
  if (Date.now() - dernier < attente) return; // il est peut-être encore en train de choisir
  ['courses', 'envie'].forEach(type => {
    const liste = aAnnoncer.filter(d => d.type === type);
    if (!liste.length) return;
    envoyer_({
      titre: titreNom_(type === 'courses' ? texte_('Courses', 'Shopping') : texte_('Pour plus tard', 'For later')),
      message: liste.map(d => libelle_(d)).join(', '),
      priorite: 2,
    });
  });
  aAnnoncer.forEach(d => modifier_('Demandes', d._ligne, { relances: 1 }));
}

/** Chaque soir : la liste des courses en attente, pour ne pas l'oublier en rentrant. */
function resumeDuSoir() {
  const courses = lireTable_('Demandes').filter(d => d.type === 'courses' && (d.statut === 'nouveau' || d.statut === 'vu'));
  if (courses.length) {
    envoyer_({
      titre: texte_('Courses à faire (' + courses.length + ')', 'Shopping to do (' + courses.length + ')'),
      message: courses.map(d => libelle_(d)).join('\n'),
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

// ---------------------------------------------------------------- Notifications (Firebase)

// Firebase envoie directement à l'appli famille installée sur chaque iPhone (bouton « Activer » dans ⚙️ Plus).

// Titre « Rikki · URGENT » : son prénom puis le contexte, en toutes lettres.
function titreNom_(suite) { return reglage_('NOM') + ' · ' + suite; }

function abonner_(p) {
  const jeton = String(p.jeton || '');
  if (jeton.length < 20 || jeton.length > 4096) throw new Error('jeton');
  const existant = lireTable_('Abonnes').find(a => a.jeton === jeton);
  const ligne = { jeton: jeton, prenom: String(p.prenom || ''), appareil: String(p.appareil || ''), date: new Date() };
  if (existant) modifier_('Abonnes', existant._ligne, ligne); else ajouter_('Abonnes', ligne);
  if (p.essai) envoyer_({ titre: texte_('Notifications activées', 'Notifications on'), message: texte_('Cet iPhone recevra les demandes de ', 'This iPhone will get requests from ') + reglage_('NOM') + '.' }, jeton);
}

function desabonner_(jeton) {
  const a = lireTable_('Abonnes').find(x => x.jeton === String(jeton || ''));
  if (a) feuille_('Abonnes').deleteRow(a._ligne);
}

// Compte de service Firebase : le fichier JSON collé dans Paramètres du projet → Propriétés du script → FCM_COMPTE_SERVICE.
function compteService_() {
  const brut = PropertiesService.getScriptProperties().getProperty('FCM_COMPTE_SERVICE');
  if (!brut) return null;
  try { return JSON.parse(brut); } catch (err) { console.error('FCM_COMPTE_SERVICE n\'est pas un JSON valide'); return null; }
}

function envoyer_(n, seulement) {
  const compte = compteService_();
  if (!compte) return;
  let abonnes = lireTable_('Abonnes').filter(a => a.jeton);
  if (seulement) abonnes = abonnes.filter(a => a.jeton === seulement);
  if (n.sauf) abonnes = abonnes.filter(a => String(a.prenom).toLowerCase() !== String(n.sauf).toLowerCase());
  if (!abonnes.length) return;
  try {
    const acces = jetonGoogle_(compte);
    const url = 'https://fcm.googleapis.com/v1/projects/' + compte.project_id + '/messages:send';
    const priorite = n.priorite || 3;
    const reponses = UrlFetchApp.fetchAll(abonnes.map(a => ({
      url: url, method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + acces }, muteHttpExceptions: true,
      payload: JSON.stringify({ message: {
        token: String(a.jeton),
        // tag : une notification avec la même étiquette remplace la précédente sur l'appareil (au lieu de s'empiler).
        data: { titre: String(n.titre || ''), message: String(n.message || ''), urgent: priorite >= 5 ? '1' : '', priorite: String(priorite), tag: String(n.tag || '') },
        webpush: { headers: { Urgency: priorite >= 4 ? 'high' : 'normal', TTL: '86400' } },
      } }),
    })));
    // Un iPhone désinstallé ou désabonné répond 404 (ou 400 « registration token ») : on le retire de la liste.
    const perimes = [];
    let recus = 0;
    reponses.forEach((r, i) => {
      const code = r.getResponseCode();
      if (code === 200) recus++;
      else if (code === 404 || (code === 400 && /registration token/i.test(r.getContentText()))) perimes.push(abonnes[i]._ligne);
      else console.error('Firebase a refusé (' + code + ') : ' + r.getContentText());
    });
    perimes.sort((a, b) => b - a).forEach(l => feuille_('Abonnes').deleteRow(l));
    console.log('Firebase : envoyé à ' + recus + ' appareil(s)' + (perimes.length ? ', ' + perimes.length + ' retiré(s)' : ''));
  } catch (err) {
    console.error('Firebase : ' + err);
  }
}

// Jeton d'accès Google (1 h) obtenu en signant une demande avec la clé du compte de service.
function jetonGoogle_(compte) {
  const cache = CacheService.getScriptCache();
  const garde = cache.get('jeton_fcm');
  if (garde) return garde;
  const b64 = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, '');
  const maintenant = Math.floor(Date.now() / 1000);
  const debut = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({
    iss: compte.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: maintenant, exp: maintenant + 3600,
  }));
  const signature = b64(Utilities.computeRsaSha256Signature(debut, compte.private_key));
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: debut + '.' + signature },
  });
  const j = JSON.parse(r.getContentText());
  if (!j.access_token) throw new Error('jeton Google refusé : ' + r.getContentText());
  cache.put('jeton_fcm', j.access_token, 3000);
  return j.access_token;
}

/** À lancer à la main depuis l'éditeur pour vérifier que les iPhones reçoivent bien. */
function testerNotification() {
  envoyer_({ titre: 'Test', message: texte_('Les notifications marchent !', 'Notifications work!'), priorite: 4 });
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

// ---------------------------------------------------------------- Agenda (calendrier Apple partagé en public)
// Dans Calendrier sur iPhone : Calendriers → (i) du calendrier → « Calendrier public » → partager le lien webcal://.
// Le serveur lit ce fichier .ics (gardé 10 minutes en cache) et renvoie les rendez-vous des 8 prochains jours.

function reglerAgenda_(lien) {
  lien = texteCourt_(lien, 500);
  if (lien && !/^(webcal|https):\/\/[^\s]+$/i.test(lien)) throw new Error('lien agenda');
  ecrireReglage_('AGENDA', lien);
  CacheService.getScriptCache().remove('agenda');
}

function agenda_() {
  const lien = reglage_('AGENDA');
  if (!lien) return [];
  const cache = CacheService.getScriptCache();
  const garde = cache.get('agenda');
  if (garde) return JSON.parse(garde);
  let liste = [];
  try {
    const r = UrlFetchApp.fetch(String(lien).replace(/^webcal:/i, 'https:'), { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() !== 200) return [];
    const debut = minuitParis_(0), fin = minuitParis_(8);
    liste = lireIcs_(r.getContentText(), debut, fin).slice(0, 40);
  } catch (err) { console.error('agenda : ' + err); return []; }
  cache.put('agenda', JSON.stringify(liste), 600);
  return liste;
}

/** Rendez-vous du fichier .ics qui touchent [debut, fin[ (dates en ms), répétitions comprises, triés. */
function lireIcs_(texte, debut, fin) {
  const lignes = String(texte).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const evenements = [];
  let ev = null;
  lignes.forEach(l => {
    if (l === 'BEGIN:VEVENT') { ev = {}; return; }
    if (l === 'END:VEVENT') { if (ev) evenements.push(ev); ev = null; return; }
    if (!ev) return;
    const m = l.match(/^([A-Z-]+)((?:;[^:]*)?):(.*)$/);
    if (!m) return;
    const params = {};
    m[2].split(';').filter(Boolean).forEach(p => { const kv = p.split('='); params[kv[0].toUpperCase()] = kv.slice(1).join('='); });
    if (m[1] === 'EXDATE') { (ev.EXDATE = ev.EXDATE || []).push(...m[3].split(',').map(v => dateIcs_(v, params))); return; }
    ev[m[1]] = { valeur: m[3], params };
  });

  const remplaces = {}; // occurrences modifiées une seule fois (RECURRENCE-ID)
  evenements.filter(x => x['RECURRENCE-ID'] && x.UID).forEach(x => { remplaces[x.UID.valeur + '|' + dateIcs_(x['RECURRENCE-ID'].valeur, x['RECURRENCE-ID'].params).ms] = true; });

  const sortie = [];
  evenements.forEach(x => {
    if (!x.DTSTART || (x.STATUS && x.STATUS.valeur === 'CANCELLED')) return;
    const d = dateIcs_(x.DTSTART.valeur, x.DTSTART.params);
    let duree = x.DTEND ? dateIcs_(x.DTEND.valeur, x.DTEND.params).ms - d.ms : dureeIcs_(x.DURATION && x.DURATION.valeur);
    if (!(duree > 0)) duree = d.journee ? 86400000 : 3600000;
    const exclues = (x.EXDATE || []).map(z => z.ms);
    const uid = x.UID ? x.UID.valeur : '';
    const departs = x.RRULE && !x['RECURRENCE-ID'] ? repetitions_(d, x.RRULE.valeur, debut - 31 * 86400000, fin) : [d.ms];
    departs.forEach(ms => {
      if (exclues.indexOf(ms) >= 0 || (x.RRULE && !x['RECURRENCE-ID'] && remplaces[uid + '|' + ms])) return;
      if (ms >= fin || ms + duree <= debut) return;
      sortie.push({
        id: (uid || texteIcs_(x.SUMMARY)).slice(0, 60) + '@' + ms,
        titre: texteCourt_(texteIcs_(x.SUMMARY), 80) || '…',
        lieu: texteCourt_(texteIcs_(x.LOCATION), 80),
        debut: new Date(ms).toISOString(), fin: new Date(ms + duree).toISOString(), journee: d.journee,
      });
    });
  });
  return sortie.sort((a, b) => a.debut.localeCompare(b.debut) || a.titre.localeCompare(b.titre));
}

const texteIcs_ = p => (p ? String(p.valeur).replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim() : '');

/** Date .ics → { ms, journee, mur: [a, mo, j, h, mi] (heure de Paris) }. Heures sans « Z » : heure de Paris. */
function dateIcs_(v, params) {
  const m = String(v).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/);
  if (!m) return { ms: NaN, journee: false, mur: [] };
  const journee = !m[4] || (params && params.VALUE === 'DATE');
  let mur = [Number(m[1]), Number(m[2]) - 1, Number(m[3]), journee ? 0 : Number(m[4]), journee ? 0 : Number(m[5])];
  if (m[7]) {
    const ms = Date.UTC(mur[0], mur[1], mur[2], mur[3], mur[4]);
    return { ms, journee: false, mur: murParis_(ms) };
  }
  return { ms: parisVersMs_(mur), journee, mur };
}

function dureeIcs_(v) {
  const m = String(v || '').match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
  if (!m) return 0;
  return ((Number(m[1] || 0) * 7 + Number(m[2] || 0)) * 24 * 60 + Number(m[3] || 0) * 60 + Number(m[4] || 0)) * 60000;
}

/** Débuts (ms) d'un rendez-vous répété, jusqu'à « fin ». Gère FREQ, INTERVAL, COUNT, UNTIL et BYDAY (hebdomadaire). */
function repetitions_(d, regle, depuis, fin) {
  const r = {};
  regle.split(';').forEach(p => { const kv = p.split('='); r[kv[0].toUpperCase()] = kv[1]; });
  const pas = Math.max(1, Number(r.INTERVAL) || 1);
  const jusqua = r.UNTIL ? dateIcs_(r.UNTIL, {}).ms + (r.UNTIL.length === 8 ? 86400000 - 1 : 0) : Infinity;
  const max = Number(r.COUNT) || Infinity;
  const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const jours = r.BYDAY && r.FREQ === 'WEEKLY' ? r.BYDAY.split(',').map(j => CODES.indexOf(j.replace(/^[+-]?\d+/, ''))).filter(j => j >= 0) : null;
  const [a, mo, j, h, mi] = d.mur;
  const sortie = [];
  let n = 0;
  for (let i = 0; i < 40000 && sortie.length < 400; i++) {
    let candidats;
    if (r.FREQ === 'DAILY') candidats = [[a, mo, j + i * pas]];
    else if (r.FREQ === 'WEEKLY') {
      const lundi = j - ((new Date(Date.UTC(a, mo, j)).getUTCDay() + 6) % 7) + i * 7 * pas;
      candidats = (jours || [new Date(Date.UTC(a, mo, j)).getUTCDay()]).map(js => [a, mo, lundi + (js + 6) % 7]).sort((x, y) => x[2] - y[2]);
    } else if (r.FREQ === 'MONTHLY') candidats = [[a, mo + i * pas, j]];
    else if (r.FREQ === 'YEARLY') candidats = [[a + i * pas, mo, j]];
    else return [d.ms];
    let fini = false;
    candidats.forEach(c => {
      const date = new Date(Date.UTC(c[0], c[1], c[2]));
      if ((r.FREQ === 'MONTHLY' || r.FREQ === 'YEARLY') && date.getUTCDate() !== j) return; // pas de 31 février
      const ms = d.journee ? parisVersMs_([date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0])
                           : parisVersMs_([date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), h, mi]);
      if (ms < d.ms) return;
      if (ms > jusqua || n >= max || ms >= fin) { fini = true; return; }
      n++;
      if (ms >= depuis) sortie.push(ms); // les vieilles occurrences comptent pour COUNT mais ne sont pas gardées
    });
    if (fini) break;
  }
  return sortie;
}

/** Heure de Paris (année, mois 0-11, jour, h, min) → ms, changements d'heure compris. */
function parisVersMs_(mur) {
  const voulu = Date.UTC(mur[0], mur[1], mur[2], mur[3], mur[4]);
  let ms = voulu;
  for (let i = 0; i < 3; i++) {
    const vu = murParis_(ms);
    ms += voulu - Date.UTC(vu[0], vu[1], vu[2], vu[3], vu[4]);
  }
  return ms;
}

function murParis_(ms) {
  const s = Utilities.formatDate(new Date(ms), FUSEAU, 'yyyy-MM-dd HH:mm').split(/[- :]/).map(Number);
  return [s[0], s[1] - 1, s[2], s[3], s[4]];
}

/** Minuit (heure de Paris) dans « dans » jours, en ms. */
function minuitParis_(dans) {
  const m = murParis_(Date.now());
  return parisVersMs_([m[0], m[1], m[2] + dans, 0, 0]);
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
