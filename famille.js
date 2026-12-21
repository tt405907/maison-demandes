// Écran de la famille : ce qu'il demande maintenant, la liste de courses, ses envies pour plus tard.
(() => {
  App.initLangue('fr');
  const t = App.t, e = App.echapper;
  const ecran = document.getElementById('ecran');
  const barre = document.getElementById('barre');
  const message = document.getElementById('message');
  let config = App.lireConfig();
  let prenom = App.lireLocal('maison.prenom', '');

  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && (d.statut === 'nouveau' || d.statut === 'vu'));

  function ligne(d, boutons) {
    const statut = d.statut === 'vu' ? `✅ ${e(t('statuts').vu)}${d.par ? ' · ' + e(d.par) : ''}` : `⏳ ${e(t('statuts').nouveau)}`;
    return `<div class="ligne${d.urgent ? ' urgente' : ''} ${d.statut}">
      <span class="emoji">${e(d.emoji)}</span>
      <div class="texte"><strong>${e(App.libelle(d))}</strong><small>${e(App.depuis(d.date))} · ${statut}</small></div>
      <div class="boutons">${boutons}</div>
    </div>`;
  }
  const bouton = (id, statut, texte, principal) =>
    `<button class="bouton${principal ? ' principal' : ''}" data-id="${e(id)}" data-statut="${statut}">${e(texte)}</button>`;

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    if (!prenom) return demanderPrenom();

    const maintenant = ouvertes(etat, 'maintenant').sort((a, b) => (b.urgent - a.urgent) || (new Date(a.date) - new Date(b.date)));
    const courses = ouvertes(etat, 'courses');
    const envies = ouvertes(etat, 'envie');
    const historique = etat.demandes.filter(d => d.statut === 'fait' || d.statut === 'annule').slice(0, 25);

    ecran.innerHTML = `
      <section class="carte">
        <h2>🔔 ${e(t('maintenant'))}</h2>
        ${maintenant.length ? maintenant.map(d => ligne(d,
            (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('jArrive'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
          : `<p class="vide">${e(t('rienMaintenant'))}</p>`}
      </section>
      <section class="carte">
        <h2>🛒 ${e(t('courses'))} (${courses.length})</h2>
        ${courses.length ? courses.map(d => ligne(d, bouton(d.id, 'fait', t('achete'), true))).join('') : `<p class="vide">${e(t('listeVide'))}</p>`}
      </section>
      <section class="carte">
        <h2>⭐ ${e(t('plusTard'))} (${envies.length})</h2>
        ${envies.length ? envies.map(d => ligne(d,
            (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('cestNote'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
          : `<p class="vide">${e(t('listeVide'))}</p>`}
      </section>
      <details class="carte">
        <summary><h2>🕘 ${e(t('historique'))}</h2></summary>
        ${historique.map(d => `<div class="ligne passee"><span class="emoji">${e(d.emoji)}</span>
          <div class="texte"><strong>${e(App.libelle(d))}</strong>
          <small>${e(App.depuis(d.maj || d.date))} · ${e(t('statuts')[d.statut])}${d.par ? ' · ' + e(d.par) : ''}</small></div></div>`).join('')}
      </details>
      <details class="carte">
        <summary><h2>⚙️ ${e(t('reglages'))}</h2></summary>
        <h3>📲 ${e(t('alertes'))}</h3>
        <p>${e(t('alertesAide'))}</p>
        <div class="copie"><code>${e(etat.topic)}</code><button class="bouton" data-copier="${e(etat.topic)}">${e(t('copier'))}</button></div>
        <h3>🔗 ${e(t('liens'))}</h3>
        ${App.estDemo(config) ? '' : `
          <p>${e(t('lienLui'))}</p>
          <div class="copie"><button class="bouton" data-partager="${e(App.lienPartage('index.html', config))}">${e(t('partager'))}</button>
            <button class="bouton" data-copier="${e(App.lienPartage('index.html', config))}">${e(t('copier'))}</button></div>
          <p>${e(t('lienFamille'))}</p>
          <div class="copie"><button class="bouton" data-partager="${e(App.lienPartage('famille.html', config))}">${e(t('partager'))}</button>
            <button class="bouton" data-copier="${e(App.lienPartage('famille.html', config))}">${e(t('copier'))}</button></div>`}
        <p><button class="bouton" id="b-prenom">✏️ ${e(t('jeSuis'))} ${e(prenom)}</button></p>
      </details>`;
  }

  function demanderPrenom() {
    ecran.innerHTML = `<section class="carte installation">
      <h2>👋 ${e(t('jeSuis'))}</h2>
      <label>${e(t('tonPrenom'))}<input id="prenom" type="text" autocomplete="given-name" value="${e(prenom)}"></label>
      <button class="bouton principal" id="ok-prenom">${e(t('enregistrer'))}</button></section>`;
    ecran.querySelector('#ok-prenom').onclick = () => {
      const v = ecran.querySelector('#prenom').value.trim();
      if (!v) return;
      prenom = v;
      App.ecrireLocal('maison.prenom', v);
      afficher(App.etat());
    };
  }

  function dessinerBarre() {
    barre.innerHTML = `<strong class="titre">🏠 ${e(t('titreFamille'))}</strong>
      <button class="bouton petit" id="b-langue">${App.langue() === 'fr' ? '🇬🇧 English' : '🇫🇷 Français'}</button>`;
    barre.querySelector('#b-langue').onclick = () => { App.changerLangue(App.langue() === 'fr' ? 'en' : 'fr'); afficher(App.etat()); };
  }

  ecran.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.id === 'b-prenom') return demanderPrenom();
    if (b.dataset.statut) return App.agir({ action: 'statut', id: b.dataset.id, statut: b.dataset.statut, par: prenom });
    if (b.dataset.copier) {
      try { await navigator.clipboard.writeText(b.dataset.copier); b.textContent = t('copie'); } catch (err) { prompt('', b.dataset.copier); }
      return;
    }
    if (b.dataset.partager) {
      if (navigator.share) navigator.share({ url: b.dataset.partager }).catch(() => {});
      else prompt('', b.dataset.partager);
    }
  });

  App.surChangement(afficher);

  function lancer(cfg) {
    config = cfg;
    App.demarrer(cfg, 20);
  }
  if (config) lancer(config);
  else ecranInstallation(ecran, lancer);
  App.enregistrerServiceWorker();
})();
