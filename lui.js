// Écran de la personne aidée : de grosses images à toucher, aucun texte à taper.
(() => {
  App.initLangue('en');
  const t = App.t, e = App.echapper;
  const ecran = document.getElementById('ecran');
  const barre = document.getElementById('barre');
  const message = document.getElementById('message');
  const annonce = document.getElementById('annonce');
  let page = 'accueil';
  let config = App.lireConfig();

  const TAILLES = [1, 1.2, 0.85];
  function appliquerTaille() { document.documentElement.style.setProperty('--echelle', App.lireLocal('maison.taille', 1)); }
  appliquerTaille();

  const ouverte = d => d.statut === 'nouveau' || d.statut === 'vu';
  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && ouverte(d));
  const surLaListe = (etat, element) => etat.demandes.find(d => d.element === element && ouverte(d));
  const recent = (iso, heures) => Date.now() - new Date(iso).getTime() < heures * 3600e3;

  function tuile(item, attributs, extra) {
    return `<button class="tuile${item.urgent ? ' urgente' : ''}${extra && extra.coche ? ' cochee' : ''}" ${attributs}>
      ${App.visuel(item)}
      <span class="nom">${e(App.libelle(item))}</span>
      ${extra && extra.coche ? `<span class="coche">✓</span>` : ''}
    </button>`;
  }

  function texteStatut(d) {
    if (d.statut === 'vu') return d.type === 'maintenant' ? t('arrive', { par: d.par || '…' }) : t('noteePar', { par: d.par || '…' });
    return t('enAttente');
  }

  function bandeauPresence(etat) {
    if (!etat.famille.length) return '';
    return `<div class="presences">${etat.famille.map(f => `
      <span class="presence ${e(f.statut)}"><span class="emoji">${EMOJIS_PRESENCE[f.statut] || '❔'}</span>
      <strong>${e(f.prenom)}</strong><small>${e(t('presences')[f.statut] || '')}</small></span>`).join('')}</div>`;
  }

  function bandeauStatuts(etat) {
    const recentes = ouvertes(etat, 'maintenant').filter(d => recent(d.date, 3)).slice(0, 3);
    if (!recentes.length) return '';
    return `<div class="statuts">${recentes.map(d => `
      <div class="statut ${d.statut}">
        <span class="mini">${App.visuel(d)}</span>
        <span>${e(App.libelle(d))}</span>
        <strong>${d.statut === 'vu' ? '✅' : '⏳'} ${e(texteStatut(d))}</strong>
      </div>`).join('')}</div>`;
  }

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    afficherAnnonce(etat);
    const cat = etat.catalogue.filter(i => i.actif !== false);

    if (page === 'accueil') {
      const nbCourses = ouvertes(etat, 'courses').length;
      const nbPlusTard = ouvertes(etat, 'envie').length;
      ecran.innerHTML = bandeauPresence(etat) + bandeauStatuts(etat) +
        `<div class="grille">${cat.filter(i => i.type === 'maintenant').map(i => tuile(i, `data-maintenant="${e(i.id)}"`)).join('')}</div>
         <div class="grille larges">
           <button class="tuile large" data-page="courses"><span class="emoji">🛒</span><span class="nom">${e(t('courses'))}</span>${nbCourses ? `<span class="pastille">${nbCourses}</span>` : ''}</button>
           <button class="tuile large" data-page="plustard"><span class="emoji">⭐</span><span class="nom">${e(t('plusTard'))}</span>${nbPlusTard ? `<span class="pastille">${nbPlusTard}</span>` : ''}</button>
         </div>`;
    } else if (page === 'courses' || page === 'plustard') {
      const type = page === 'courses' ? 'courses' : 'envie';
      const items = cat.filter(i => i.type === type);
      const cats = [...new Set(items.map(i => i.cat))];
      const nb = ouvertes(etat, type).length;
      const photosEnvies = type === 'envie' ? ouvertes(etat, 'envie').filter(d => d.element === 'photo') : [];
      ecran.innerHTML = `
        <div class="navigation">
          <button class="bouton retour" data-page="accueil">⬅️ ${e(t('retour'))}</button>
          ${type === 'courses' ? `<button class="bouton" data-page="liste">📋 ${e(t('maListe'))} (${nb})</button>` : ''}
        </div>
        ${type === 'envie' ? `<div class="grille">
            <label class="tuile photo-tuile"><span class="emoji">📷</span><span class="nom">${e(t('prendrePhoto'))}</span>
              <input type="file" accept="image/*" capture="environment" id="photo-envie" hidden></label>
            ${photosEnvies.map(d => tuile(d, `data-retirer="${e(d.id)}"`, { coche: true })).join('')}
          </div>` : ''}
        ${cats.map(c => `<h2>${e(App.nomCategorie(c))}</h2>
          <div class="grille">${items.filter(i => i.cat === c).map(i => tuile(i, `data-liste="${e(i.id)}"`, { coche: !!surLaListe(etat, i.id) })).join('')}</div>`).join('')}`;
      const entree = ecran.querySelector('#photo-envie');
      if (entree) entree.onchange = () => envoyerPhotoEnvie(entree.files[0]);
    } else if (page === 'liste') {
      const liste = ouvertes(etat, 'courses');
      ecran.innerHTML = `
        <div class="navigation"><button class="bouton retour" data-page="courses">⬅️ ${e(t('retour'))}</button></div>
        <h2>📋 ${e(t('maListe'))}</h2>
        ${liste.length ? `<div class="grille">${liste.map(d => tuile(d, `data-liste="${e(d.element)}"`, { coche: true })).join('')}</div>`
                       : `<p class="vide">${e(t('listeVide'))}</p>`}`;
    }
  }

  function dessinerBarre() {
    barre.innerHTML = `
      <button class="bouton petit" id="b-langue">${App.langue() === 'en' ? '🇫🇷 Français' : '🇬🇧 English'}</button>
      <button class="bouton petit" id="b-voix">${App.voixActive() ? '🔊' : '🔇'} ${e(t('voix'))}</button>
      <button class="bouton petit" id="b-taille">🔠 ${e(t('taille'))}</button>`;
    barre.querySelector('#b-langue').onclick = () => { App.changerLangue(App.langue() === 'en' ? 'fr' : 'en'); afficher(App.etat()); };
    barre.querySelector('#b-voix').onclick = () => { App.basculerVoix(); dessinerBarre(); };
    barre.querySelector('#b-taille').onclick = () => {
      const actuelle = App.lireLocal('maison.taille', 1);
      App.ecrireLocal('maison.taille', TAILLES[(TAILLES.indexOf(actuelle) + 1) % TAILLES.length]);
      appliquerTaille();
    };
  }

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
    const titre = rappel ? '⏰ ' + t('rappel') : '💬 ' + t('messageDe', { de: msg.de || '…' });
    annonce.innerHTML = `<div class="boite">
        <div class="titre-annonce">${e(titre)}</div>
        <div class="geant">${App.visuel(sujet)}</div>
        <div class="nom">${e(App.libelle(sujet))}</div>
        <div class="actions"><button class="bouton principal" id="a-ok">${rappel ? '✅ ' + e(t('cEstFait')) : '👍 ' + e(t('ok'))}</button></div>
      </div>`;
    annonce.hidden = false;
    if (!dejaLus.has(sujet.id)) { dejaLus.add(sujet.id); App.parler(titre.replace(/^\S+ /, '') + '. ' + App.libelle(sujet)); }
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
        <div class="geant">${App.visuel(item)}</div>
        <div class="nom">${e(App.libelle(item))}</div>
        <div class="titre-ok">✅ ${e(titre)}</div>
        ${item.type === 'maintenant' ? `<div class="sous-titre">${e(t('quelquUnArrive'))}</div>` : ''}
        <div class="actions">
          ${demandeId ? `<button class="bouton" id="c-annuler">↩️ ${e(t('annuler'))}</button>` : ''}
          <button class="bouton principal" id="c-ok">👍 ${e(t('ok'))}</button>
        </div>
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
      confirmer({ emoji: '📷', image: data, fr: 'Photo', en: 'Photo', type: 'envie' }, id, t('photoEnvoyee'));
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

    if (b.dataset.maintenant) {
      const item = etat.catalogue.find(i => i.id === b.dataset.maintenant);
      // Déjà demandé il y a moins de 10 minutes : on ne renvoie pas, on montre où ça en est.
      const deja = ouvertes(etat, 'maintenant').find(d => d.element === item.id && recent(d.date, 1 / 6));
      if (deja) { App.parler(App.libelle(item) + '. ' + texteStatut(deja)); confirmer(item, deja.id, texteStatut(deja)); return; }
      const id = App.agir({ action: 'demande', element: item.id });
      App.parler(App.libelle(item) + '. ' + t('envoyeVoix'));
      confirmer(item, id, t('envoye'));
      return;
    }

    if (b.dataset.retirer) {
      App.agir({ action: 'statut', id: b.dataset.retirer, statut: 'annule' });
      App.parler(t('retireCourses'));
      return;
    }

    if (b.dataset.liste) {
      const item = etat.catalogue.find(i => i.id === b.dataset.liste) || etat.demandes.find(d => d.element === b.dataset.liste);
      const existante = surLaListe(etat, b.dataset.liste);
      if (existante) {
        App.agir({ action: 'statut', id: existante.id, statut: 'annule' });
        App.parler(App.libelle(item) + '. ' + t('retireCourses'));
      } else {
        App.agir({ action: 'demande', element: item.id });
        App.parler(App.libelle(item) + '. ' + (item.type === 'envie' ? t('ajoutePlusTard') : t('ajouteCourses')));
      }
    }
  });

  App.surChangement(afficher);

  function lancer(cfg) {
    config = cfg;
    App.demarrer(cfg, 10);
  }
  if (config) lancer(config);
  else ecranInstallation(ecran, lancer);
  App.enregistrerServiceWorker();
})();
