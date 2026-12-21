// Écran de la personne aidée : de grosses images à toucher, aucun texte à taper.
(() => {
  App.initLangue('en');
  const t = App.t, e = App.echapper;
  const ecran = document.getElementById('ecran');
  const barre = document.getElementById('barre');
  const message = document.getElementById('message');
  let page = 'accueil';
  let config = App.lireConfig();

  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && (d.statut === 'nouveau' || d.statut === 'vu'));
  const surLaListe = (etat, element) => etat.demandes.find(d => d.element === element && (d.statut === 'nouveau' || d.statut === 'vu'));

  function tuile(item, attributs, extra) {
    return `<button class="tuile${item.urgent ? ' urgente' : ''}${extra && extra.coche ? ' cochee' : ''}" ${attributs}>
      <span class="emoji">${e(item.emoji)}</span>
      <span class="nom">${e(App.libelle(item))}</span>
      ${extra && extra.coche ? `<span class="coche">✓</span>` : ''}
    </button>`;
  }

  function texteStatut(d) {
    if (d.statut === 'vu') return d.type === 'maintenant' ? t('arrive', { par: d.par || '…' }) : t('noteePar', { par: d.par || '…' });
    return t('enAttente');
  }

  function bandeauStatuts(etat) {
    const recentes = ouvertes(etat, 'maintenant').filter(d => Date.now() - new Date(d.date).getTime() < 3 * 3600e3).slice(0, 3);
    if (!recentes.length) return '';
    return `<div class="statuts">${recentes.map(d => `
      <div class="statut ${d.statut}">
        <span class="emoji">${e(d.emoji)}</span>
        <span>${e(App.libelle(d))}</span>
        <strong>${d.statut === 'vu' ? '✅' : '⏳'} ${e(texteStatut(d))}</strong>
      </div>`).join('')}</div>`;
  }

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    const cat = etat.catalogue.filter(i => i.actif !== false);

    if (page === 'accueil') {
      const nbCourses = ouvertes(etat, 'courses').length;
      const nbPlusTard = ouvertes(etat, 'envie').length;
      ecran.innerHTML = bandeauStatuts(etat) +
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
      ecran.innerHTML = `
        <div class="navigation">
          <button class="bouton retour" data-page="accueil">⬅️ ${e(t('retour'))}</button>
          ${type === 'courses' ? `<button class="bouton" data-page="liste">📋 ${e(t('maListe'))} (${nb})</button>` : ''}
        </div>
        ${cats.map(c => `<h2>${e(App.nomCategorie(c))}</h2>
          <div class="grille">${items.filter(i => i.cat === c).map(i => tuile(i, `data-liste="${e(i.id)}"`, { coche: !!surLaListe(etat, i.id) })).join('')}</div>`).join('')}`;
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
      <button class="bouton petit" id="b-voix">${App.voixActive() ? '🔊' : '🔇'} ${e(t('voix'))}</button>`;
    barre.querySelector('#b-langue').onclick = () => { App.changerLangue(App.langue() === 'en' ? 'fr' : 'en'); afficher(App.etat()); };
    barre.querySelector('#b-voix').onclick = () => { App.basculerVoix(); dessinerBarre(); };
  }

  // ---- Fenêtre de confirmation après un appui ----
  let minuterie = null;
  function confirmer(item, demandeId, titre) {
    const fenetre = document.getElementById('confirmation');
    fenetre.innerHTML = `
      <div class="boite">
        <div class="emoji geant">${e(item.emoji)}</div>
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
      const deja = ouvertes(etat, 'maintenant').find(d => d.element === item.id && Date.now() - new Date(d.date).getTime() < 10 * 60e3);
      if (deja) { App.parler(App.libelle(item) + '. ' + texteStatut(deja)); confirmer(item, deja.id, texteStatut(deja)); return; }
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      App.agir({ action: 'demande', id, element: item.id });
      App.parler(App.libelle(item) + '. ' + t('envoyeVoix'));
      confirmer(item, id, t('envoye'));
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
