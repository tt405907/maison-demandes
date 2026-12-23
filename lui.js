// Écran de la personne aidée : de grosses images à toucher, aucun texte à taper.
(() => {
  App.initLangue('en');
  const t = App.t, e = App.echapper;
  const ecran = document.getElementById('ecran');
  const barre = document.getElementById('barre');
  const message = document.getElementById('message');
  const annonce = document.getElementById('annonce');
  let page = 'accueil';
  let sourceAgenda = null; // calendrier choisi dans les réglages (apple, google, outlook, autre) : on montre ses étapes
  let retraitDemande = false; // « Retirer le calendrier » touché une fois : on demande confirmation dans la page
  let config = App.lireConfig();

  const TAILLES = [1, 1.2, 0.85];
  function appliquerTaille() { document.documentElement.style.setProperty('--echelle', App.lireLocal('maison.taille', 1)); }
  appliquerTaille();

  const ouverte = d => d.statut === 'nouveau' || d.statut === 'vu';
  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && ouverte(d));
  const surLaListe = (etat, element) => etat.demandes.find(d => d.element === element && ouverte(d));
  const recent = (iso, heures) => Date.now() - new Date(iso).getTime() < heures * 3600e3;
  const categorie = (item) => item.cat || ((App.etat().catalogue.find(i => i.id === item.element) || {}).cat) || (item.type === 'envie' ? 'envies' : '');

  function tuile(item, attributs, extra) {
    const coche = extra && extra.coche;
    // Une tuile urgente reste normale ; elle passe en rouge seulement quand sa demande est en cours (touchée, pas encore faite).
    const alerte = item.urgent && extra && extra.enCours;
    return `<button class="tuile${alerte ? ' urgente' : ''}${coche ? ' cochee' : ''}" data-cat="${e(categorie(item))}" ${attributs}>
      <span class="plaque">${App.visuel(item)}</span>
      <span class="nom">${e(App.libelle(item))}</span>
      ${coche ? `<span class="coche">${icone('check')}</span>` : ''}
    </button>`;
  }

  // Courses : les produits d'un même groupe (beurre doux, demi-sel…) n'ont qu'une tuile, qui ouvre leurs choix.
  function tuilesListe(etat, items) {
    const vus = new Set();
    return items.map(i => {
      if (!i.groupe || !GROUPES[i.groupe]) return tuile(i, `data-liste="${e(i.id)}"`, { coche: !!surLaListe(etat, i.id) });
      if (vus.has(i.groupe)) return '';
      vus.add(i.groupe);
      const variantes = items.filter(x => x.groupe === i.groupe);
      return tuile(tuileGroupe(i.groupe, variantes), `data-groupe="${e(i.groupe)}"`, { coche: variantes.some(x => surLaListe(etat, x.id)) });
    }).join('');
  }
  function tuileGroupe(groupe, variantes) {
    const g = GROUPES[groupe], avecImage = variantes.find(x => x.image);
    return { emoji: g.emoji, image: avecImage ? avecImage.image : '', fr: g.fr, en: g.en, cat: variantes[0].cat };
  }

  let groupeOuvert = null;
  function ouvrirGroupe(etat) {
    const fenetre = document.getElementById('confirmation');
    const variantes = etat.catalogue.filter(i => i.groupe === groupeOuvert && i.actif !== false);
    if (!variantes.length) { groupeOuvert = null; fenetre.hidden = true; return; }
    clearTimeout(minuterie);
    fenetre.innerHTML = `<div class="boite boite-groupe">
        <div class="nom">${e(App.libelle(GROUPES[groupeOuvert]))}</div>
        <div class="sous-titre">${e(t('choisis'))}</div>
        <div class="grille">${variantes.map(i => tuile(i, `data-liste="${e(i.id)}"`, { coche: !!surLaListe(etat, i.id) })).join('')}</div>
        <div class="actions"><button class="bouton principal" id="g-ok">${icone('check')}${e(t('ok'))}</button></div>
      </div>`;
    fenetre.hidden = false;
    fenetre.querySelector('#g-ok').onclick = () => { groupeOuvert = null; fenetre.hidden = true; };
    fenetre.querySelectorAll('[data-liste]').forEach(b => { b.onclick = () => basculerListe(App.etat(), b.dataset.liste); });
  }

  // Ajoute ou retire un produit de la liste de courses (ou de « pour plus tard »), avec la voix.
  function basculerListe(etat, id) {
    const item = etat.catalogue.find(i => i.id === id) || etat.demandes.find(d => d.element === id);
    const existante = surLaListe(etat, id);
    if (existante) {
      App.agir({ action: 'statut', id: existante.id, statut: 'annule' });
      App.parler(App.libelle(item) + '. ' + t('retireCourses'));
    } else {
      App.agir({ action: 'demande', element: item.id });
      App.parler(App.libelle(item) + '. ' + (item.type === 'envie' ? t('ajoutePlusTard') : t('ajouteCourses')));
    }
  }

  function texteStatut(d) {
    if (d.statut === 'vu') return d.type === 'maintenant' ? t('arrive', { par: d.par || '…' }) : t('noteePar', { par: d.par || '…' });
    return t('enAttente');
  }

  function bandeauPresence(etat) {
    // Seuls ceux qui sont en voyage s'affichent : les autres n'annoncent rien.
    const enVoyage = etat.famille.filter(f => f.statut === 'absent');
    if (!enVoyage.length) return '';
    return `<div class="presences">${enVoyage.map(f => `
      <div class="presence verre ${e(f.statut)}">
        <span class="avatar">${e(initiale(f.prenom))}<span class="lieu">${EMOJIS_PRESENCE[f.statut] || ''}</span></span>
        <span class="qui"><strong>${e(f.prenom)}</strong><small>${e(t('presences')[f.statut] || '')}</small></span>
      </div>`).join('')}</div>`;
  }

  function bandeauStatuts(etat) {
    const recentes = ouvertes(etat, 'maintenant').filter(d => recent(d.date, 3)).slice(0, 3);
    if (!recentes.length) return '';
    return `<div class="statuts">${recentes.map(d => `
      <div class="statut ${d.statut}">
        <span class="mini" data-cat="${e(categorie(d))}">${App.visuel(d)}</span>
        <span class="quoi">${e(App.libelle(d))}</span>
        <strong class="etat">${d.statut === 'vu' ? icone('check') : '<span class="point"></span>'}${e(texteStatut(d))}</strong>
        <button class="annuler-statut" data-annuler="${e(d.id)}" aria-label="${e(t('annuler'))}">${icone('fermer')}${e(t('annuler'))}</button>
      </div>`).join('')}</div>`;
  }

  // Ses rendez-vous d'aujourd'hui et de demain (calendrier Apple), touchés = lus à voix haute.
  function bandeauAgenda(etat) {
    const jours = App.joursRdv(etat.agenda || []).slice(0, 2)
      .filter(j => j.titre === t('aujourdhui') || j.titre === t('demain'));
    if (!jours.length) return '';
    return `<section class="agenda-lui verre">${jours.map(j => `
      <div class="jour-agenda"><h2>${e(j.titre)}</h2>${j.rdv.slice(0, 4).map(r => {
        const heure = App.heureRdv(r);
        const passe = !r.journee && new Date(r.fin) < new Date();
        return `<button class="rdv${passe ? ' passe' : ''}" data-dire="${e(j.titre + '. ' + (r.journee ? '' : heure + '. ') + r.titre)}">
          <span class="rdv-heure${r.journee ? ' journee' : ''}">${e(heure)}</span>
          <span class="rdv-emoji">${App.emojiRdv(r.titre)}</span>
          <span class="rdv-titre">${e(r.titre)}${r.lieu ? `<small>${e(r.lieu)}</small>` : ''}</span>
        </button>`;
      }).join('')}</div>`).join('')}</section>`;
  }

  function enTete(titre, droite) {
    return `<div class="navigation verre">
      <button class="bouton retour" data-page="${page === 'liste' ? 'courses' : 'accueil'}">${icone('retour')}${e(t('retour'))}</button>
      <h1 class="titre-page">${e(titre)}</h1>
      <span class="droite">${droite || ''}</span>
    </div>`;
  }

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    afficherAnnonce(etat);
    if (groupeOuvert) ouvrirGroupe(etat); // garde les coches de la fenêtre de choix à jour
    const cat = etat.catalogue.filter(i => i.actif !== false);

    if (page === 'accueil') {
      const nbCourses = ouvertes(etat, 'courses').length;
      const nbPlusTard = ouvertes(etat, 'envie').length;
      const sous = n => n ? t('surLaListe', { n }) : t('rienSurLaListe');
      ecran.innerHTML = bandeauPresence(etat) + bandeauStatuts(etat) + bandeauAgenda(etat) + `
        <h2 class="titre-section">${e(t('deQuoiBesoin'))}</h2>
        <div class="grille">${cat.filter(i => i.type === 'maintenant').map(i => tuile(i, `data-maintenant="${e(i.id)}"`, { enCours: ouvertes(etat, 'maintenant').some(d => d.element === i.id) })).join('')}</div>
        <div class="grille larges">
          <button class="tuile large courses" data-page="courses">
            <span class="plaque">🛒</span>
            <span class="texte"><span class="nom">${e(t('courses'))}</span><span class="sous">${e(sous(nbCourses))}</span></span>
            ${nbCourses ? `<span class="pastille">${nbCourses}</span>` : ''}
          </button>
          <button class="tuile large plustard" data-page="plustard">
            <span class="plaque">⭐</span>
            <span class="texte"><span class="nom">${e(t('plusTard'))}</span><span class="sous">${e(sous(nbPlusTard))}</span></span>
            ${nbPlusTard ? `<span class="pastille">${nbPlusTard}</span>` : ''}
          </button>
        </div>`;
    } else if (page === 'courses' || page === 'plustard') {
      const type = page === 'courses' ? 'courses' : 'envie';
      const items = cat.filter(i => i.type === type);
      const cats = [...new Set(items.map(i => i.cat))];
      const nb = ouvertes(etat, type).length;
      const photosEnvies = type === 'envie' ? ouvertes(etat, 'envie').filter(d => d.element === 'photo') : [];
      ecran.innerHTML = enTete(type === 'courses' ? t('courses') : t('plusTard'),
          type === 'courses' ? `<button class="bouton" data-page="liste">${icone('liste')}${e(t('maListe'))}<span class="compte">${nb}</span></button>` : '') +
        `<p class="consigne">${e(t('toucherPourAjouter'))}</p>
        ${type === 'envie' ? `<div class="grille">
            <label class="tuile photo-tuile" data-cat="envies"><span class="plaque">${icone('photo')}</span><span class="nom">${e(t('prendrePhoto'))}</span>
              <input type="file" accept="image/*" capture="environment" id="photo-envie" hidden></label>
            ${photosEnvies.map(d => tuile(d, `data-retirer="${e(d.id)}"`, { coche: true })).join('')}
          </div>` : ''}
        ${cats.map(c => `${cats.length > 1 ? `<h2 class="titre-section">${e(App.nomCategorie(c))}</h2>` : '<div class="espace"></div>'}
          <div class="grille">${tuilesListe(etat, items.filter(i => i.cat === c))}</div>`).join('')}`;
      const entree = ecran.querySelector('#photo-envie');
      if (entree) entree.onchange = () => envoyerPhotoEnvie(entree.files[0]);
    } else if (page === 'reglages') {
      // Le rafraîchissement automatique ne doit pas effacer un lien en cours de saisie.
      const saisie = ecran.querySelector('#lien-agenda-lui');
      const valeur = saisie ? saisie.value : '';
      ecran.innerHTML = enTete(t('reglagesTitre')) + `
        <section class="reglage verre">
          <h2>${icone('lien')}${e(t('monAgenda'))}</h2>
          ${etat.agendaLien ? `
            <p class="relie">${icone('check')}${e(t('agendaRelie', { n: (etat.agenda || []).length }))}</p>
            ${retraitDemande ? `<p class="question">${e(t('agendaRetirerQuestion'))}</p>
              <div class="actions-reglage"><button class="bouton secondaire grand" data-action="retirer-non">${e(t('annuler'))}</button>
              <button class="bouton danger grand" data-action="retirer-oui">${icone('corbeille')}${e(t('agendaRetirerTout'))}</button></div>`
            : `<div class="actions-reglage"><button class="bouton danger grand" data-action="retirer">${icone('corbeille')}${e(t('agendaRetirerTout'))}</button></div>`}`
          : !sourceAgenda ? `<p class="question">${e(t('quelCalendrier'))}</p>
            <div class="choix-agenda">${Object.entries(t('sourcesAgenda')).map(([cle, s]) => `
              <button class="choix" data-source="${cle}"><span class="choix-emoji">${s.emoji}</span>${e(s.nom)}</button>`).join('')}</div>
            <p class="aide-agenda">${e(t('pasSur'))}</p>`
          : `<p class="source-choisie">${t('sourcesAgenda')[sourceAgenda].emoji} ${e(t('sourcesAgenda')[sourceAgenda].nom)}</p>
            <ol class="etapes-agenda">${t('sourcesAgenda')[sourceAgenda].etapes.concat(t('collerIci')).map(x => `<li>${e(x)}</li>`).join('')}</ol>
            <input id="lien-agenda-lui" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="${e(t('agendaLien'))}" value="${e(valeur)}">
            <div class="actions-reglage"><button class="bouton secondaire grand" data-action="coller">${e(t('coller'))}</button>
            <button class="bouton principal grand" data-action="enregistrer-agenda">${icone('check')}${e(t('enregistrer'))}</button></div>
            <button class="lien-discret" data-source="">${icone('retour')}${e(t('autreCalendrier'))}</button>`}
        </section>`;
    } else if (page === 'liste') {
      const liste = ouvertes(etat, 'courses');
      ecran.innerHTML = enTete(t('maListe')) +
        (liste.length ? `<div class="grille">${liste.map(d => tuile(d, `data-liste="${e(d.element)}"`, { coche: true })).join('')}</div>`
                      : `<p class="vide">${e(t('listeVide'))}</p>`);
    }
  }

  // ---- Barre du haut : l'heure et la date (repères utiles), et trois réglages discrets ----
  function dessinerBarre() {
    const l = App.langue() === 'en' ? 'en-GB' : 'fr-FR';
    const maintenant = new Date();
    const date = new Intl.DateTimeFormat(l, { weekday: 'long', day: 'numeric', month: 'long' }).format(maintenant);
    barre.innerHTML = `
      <div class="horloge">
        <span class="date">${e(date.charAt(0).toUpperCase() + date.slice(1))}</span>
        <span class="heure">${e(new Intl.DateTimeFormat(l, { hour: '2-digit', minute: '2-digit' }).format(maintenant))}</span>
      </div>
      <div class="outils verre">
        <div class="langues" role="group" aria-label="${e(t('langue'))}">
          <button data-langue="en"${App.langue() === 'en' ? ' class="actif"' : ''}>EN</button><button data-langue="fr"${App.langue() === 'fr' ? ' class="actif"' : ''}>FR</button>
        </div>
        <button class="rond${App.voixActive() ? '' : ' eteint'}" id="b-voix" aria-label="${e(t('voix'))}">${icone(App.voixActive() ? 'voix' : 'muet')}</button>
        <button class="rond" id="b-taille" aria-label="${e(t('taille'))}">${icone('taille')}</button>
        <button class="rond maintenir" id="b-reglages" aria-label="${e(t('reglagesTitre'))}">${icone('reglages')}</button>
      </div>`;
    // Réglages : appui long de 2 secondes, pour qu'un toucher par erreur ne les ouvre pas.
    const br = barre.querySelector('#b-reglages');
    let attente = null;
    const lacher = () => { clearTimeout(attente); br.classList.remove('appui'); };
    br.onpointerdown = () => {
      br.classList.add('appui');
      attente = setTimeout(() => { lacher(); retraitDemande = false; page = 'reglages'; afficher(App.etat()); window.scrollTo(0, 0); }, 2000);
    };
    br.onpointerup = br.onpointerleave = br.onpointercancel = lacher;
    br.onclick = () => { if (page !== 'reglages') App.toast(t('maintenirReglages')); };
    br.oncontextmenu = ev => ev.preventDefault();
    barre.querySelectorAll('[data-langue]').forEach(b => { b.onclick = () => { App.changerLangue(b.dataset.langue); afficher(App.etat()); }; });
    barre.querySelector('#b-voix').onclick = () => { App.basculerVoix(); dessinerBarre(); };
    barre.querySelector('#b-taille').onclick = () => {
      const actuelle = App.lireLocal('maison.taille', 1);
      App.ecrireLocal('maison.taille', TAILLES[(TAILLES.indexOf(actuelle) + 1) % TAILLES.length]);
      appliquerTaille();
    };
  }
  setInterval(dessinerBarre, 30000);

  // ---- Rappels et messages de la famille : affichés en grand, lus à voix haute une fois ----
  const dejaLus = new Set();
  let annonceAffichee = null;
  function afficherAnnonce(etat) {
    const rappel = etat.demandes.find(d => d.type === 'rappel' && d.statut === 'nouveau' && recent(d.date, 6));
    const msg = rappel ? null : etat.messages.find(m => !m.lu && recent(m.date, 24));
    const sujet = rappel || msg;
    if (!sujet) { annonce.hidden = true; annonceAffichee = null; return; }
    if (annonceAffichee === sujet.id) return;
    annonceAffichee = sujet.id;
    const titre = rappel ? t('rappel') : t('messageDe', { de: msg.de || '…' });
    annonce.className = 'confirmation annonce ' + (rappel ? 'annonce-rappel' : 'annonce-message');
    annonce.innerHTML = `<div class="boite">
        <div class="etiquette-annonce">${icone(rappel ? 'horloge' : 'message')}${e(titre)}</div>
        <div class="plaque geant" data-cat="${rappel ? 'besoins' : 'messages'}">${App.visuel(sujet)}</div>
        <div class="nom">${e(App.libelle(sujet))}</div>
        <div class="actions"><button class="bouton principal enorme" id="a-ok">${icone('check')}${e(rappel ? t('cEstFait') : t('ok'))}</button></div>
      </div>`;
    annonce.hidden = false;
    if (!dejaLus.has(sujet.id)) { dejaLus.add(sujet.id); App.parler(titre + '. ' + App.libelle(sujet)); }
    annonce.querySelector('#a-ok').onclick = () => {
      if (rappel) App.agir({ action: 'statut', id: rappel.id, statut: 'fait', par: App.etat().nom || '' });
      else App.agir({ action: 'lu', id: msg.id });
    };
  }

  // ---- Fenêtre de confirmation après un appui ----
  let minuterie = null;
  function confirmer(item, demandeId, titre) {
    const fenetre = document.getElementById('confirmation');
    fenetre.innerHTML = `
      <div class="boite">
        <div class="plaque geant" data-cat="${e(categorie(item))}">${App.visuel(item)}</div>
        <div class="nom">${e(App.libelle(item))}</div>
        <div class="titre-ok"><span class="rond-ok">${icone('check')}</span>${e(titre)}</div>
        ${item.type === 'maintenant' ? `<div class="sous-titre">${e(t('quelquUnArrive'))}</div>` : ''}
        <div class="actions">
          ${demandeId ? `<button class="bouton secondaire" id="c-annuler">${icone('annuler')}${e(t('annuler'))}</button>` : ''}
          <button class="bouton principal" id="c-ok">${e(t('ok'))}</button>
        </div>
        <div class="minuterie"><span></span></div>
      </div>`;
    fenetre.hidden = false;
    const fermer = () => { fenetre.hidden = true; clearTimeout(minuterie); };
    fenetre.querySelector('#c-ok').onclick = fermer;
    const annuler = fenetre.querySelector('#c-annuler');
    if (annuler) annuler.onclick = () => { App.agir({ action: 'statut', id: demandeId, statut: 'annule' }); App.parler(t('annule')); fermer(); };
    clearTimeout(minuterie);
    minuterie = setTimeout(fermer, 10000);
  }

  async function envoyerPhotoEnvie(fichier) {
    if (!fichier) return;
    try {
      const data = await App.preparerPhoto(fichier);
      const id = App.agir({ action: 'photoLibre', data });
      App.parler(t('photoEnvoyee'));
      confirmer({ emoji: '📷', image: data, fr: 'Photo', en: 'Photo', type: 'envie', cat: 'envies' }, id, t('photoEnvoyee'));
    } catch (err) { App.toast(t('photoTropLourde')); }
  }

  // ---- Appuis ----
  let dernierAppui = 0;
  ecran.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (Date.now() - dernierAppui < 700) return; // évite les doubles appuis involontaires
    dernierAppui = Date.now();
    const etat = App.etat();

    if (b.dataset.page) { page = b.dataset.page; afficher(etat); window.scrollTo(0, 0); return; }
    if (b.dataset.dire) { App.parler(b.dataset.dire); return; }

    if (b.dataset.annuler) {
      App.agir({ action: 'statut', id: b.dataset.annuler, statut: 'annule' });
      App.parler(t('annule'));
      return;
    }
    if ('source' in b.dataset) { sourceAgenda = b.dataset.source || null; afficher(etat); return; }
    if (b.dataset.action === 'coller') {
      const champ = ecran.querySelector('#lien-agenda-lui');
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(x => { champ.value = x.trim(); }).catch(() => champ.focus());
      else champ.focus();
      return;
    }
    if (b.dataset.action === 'enregistrer-agenda') {
      const lien = ecran.querySelector('#lien-agenda-lui').value.trim();
      if (!/^(webcal|https):\/\/\S+$/i.test(lien)) { App.toast(t('agendaLienInvalide')); return; }
      App.agir({ action: 'agenda', lien });
      App.parler(t('agendaEnregistre'));
      return;
    }
    if (b.dataset.action === 'retirer') { retraitDemande = true; afficher(etat); return; }
    if (b.dataset.action === 'retirer-non') { retraitDemande = false; afficher(etat); return; }
    if (b.dataset.action === 'retirer-oui') {
      retraitDemande = false;
      App.agir({ action: 'agenda', lien: '' });
      App.parler(t('agendaRetire'));
      return;
    }

    if (b.dataset.maintenant) {
      const item = etat.catalogue.find(i => i.id === b.dataset.maintenant);
      // Déjà demandé et pas encore fait (tuile rouge) : on ne renvoie pas, on montre où ça en est, avec « Annuler ».
      const deja = ouvertes(etat, 'maintenant').find(d => d.element === item.id);
      if (deja) { App.parler(App.libelle(item) + '. ' + texteStatut(deja)); confirmer(item, deja.id, texteStatut(deja)); return; }
      const id = App.agir({ action: 'demande', element: item.id });
      App.parler(App.libelle(item)); // juste le nom du bouton : « envoyé » à voix haute n'apporte rien
      confirmer(item, id, t('envoye'));
      return;
    }

    if (b.dataset.retirer) {
      App.agir({ action: 'statut', id: b.dataset.retirer, statut: 'annule' });
      App.parler(t('retireCourses'));
      return;
    }

    if (b.dataset.groupe) { groupeOuvert = b.dataset.groupe; App.parler(App.libelle(GROUPES[groupeOuvert])); ouvrirGroupe(etat); return; }
    if (b.dataset.liste) basculerListe(etat, b.dataset.liste);
  });

  App.surChangement(afficher);

  function lancer(cfg) {
    config = cfg;
    App.demarrer(cfg, 10);
  }
  if (config) lancer(config);
  else { dessinerBarre(); ecranInstallation(ecran, lancer); }
  App.enregistrerServiceWorker();
})();
