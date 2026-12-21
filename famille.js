// Écran de la famille : ses demandes, les courses, les messages vers lui, et les réglages (images, rappels, liens).
(() => {
  App.initLangue('fr');
  const t = App.t, e = App.echapper;
  const ecran = document.getElementById('ecran');
  const barre = document.getElementById('barre');
  const onglets = document.getElementById('onglets');
  const message = document.getElementById('message');
  const modale = document.getElementById('modale');
  let config = App.lireConfig();
  let prenom = App.lireLocal('maison.prenom', '');
  let onglet = App.lireLocal('maison.onglet', 'demandes');
  let filtreCatalogue = 'maintenant';
  let saisiePrenom = false; // pendant la saisie du prénom, le rafraîchissement automatique ne doit pas effacer le champ

  const ouverte = d => d.statut === 'nouveau' || d.statut === 'vu';
  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && ouverte(d));

  function ligne(d, boutons, sansStatut) {
    const statut = d.statut === 'vu' ? `✅ ${e(t('statuts').vu)}${d.par ? ' · ' + e(d.par) : ''}`
      : d.statut === 'fait' ? `✅ ${e(t('statuts').fait)}${d.par ? ' · ' + e(d.par) : ''}` : `⏳ ${e(t('statuts').nouveau)}`;
    return `<div class="ligne${d.urgent ? ' urgente' : ''} ${d.statut}">
      <span class="mini">${App.visuel(d)}</span>
      <div class="texte"><strong>${e(App.libelle(d))}</strong>
        <small>${e(App.depuis(d.date))}${d.de && d.de !== 'auto' ? ' · ' + e(d.de) : ''}${sansStatut ? '' : ' · ' + statut}</small></div>
      <div class="boutons">${boutons}</div>
    </div>`;
  }
  const bouton = (id, statut, texte, principal) =>
    `<button class="bouton${principal ? ' principal' : ''}" data-id="${e(id)}" data-statut="${statut}">${e(texte)}</button>`;
  const vide = (texte) => `<p class="vide">${e(texte)}</p>`;

  // ---------------------------------------------------------------- Affichage

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    if (saisiePrenom) return;
    if (!prenom) { onglets.innerHTML = ''; return demanderPrenom(); }
    dessinerOnglets(etat);
    const rendu = { demandes: ongletDemandes, courses: ongletCourses, messages: ongletMessages, plus: ongletPlus }[onglet] || ongletDemandes;
    ecran.innerHTML = rendu(etat);
    if (!modale.hidden && modale.dataset.rafraichir) rafraichirModale();
  }

  function dessinerBarre() {
    barre.innerHTML = `<strong class="titre">🏠 ${e(t('titreFamille'))}</strong>
      <button class="bouton petit" id="b-langue">${App.langue() === 'fr' ? '🇬🇧 English' : '🇫🇷 Français'}</button>`;
    barre.querySelector('#b-langue').onclick = () => { App.changerLangue(App.langue() === 'fr' ? 'en' : 'fr'); afficher(App.etat()); };
  }

  function dessinerOnglets(etat) {
    const nb = { demandes: ouvertes(etat, 'maintenant').length, courses: ouvertes(etat, 'courses').length };
    const icones = { demandes: '🔔', courses: '🛒', messages: '💬', plus: '⚙️' };
    onglets.innerHTML = Object.keys(icones).map(o => `
      <button class="onglet${o === onglet ? ' actif' : ''}" data-onglet="${o}">
        <span>${icones[o]}</span>${e(t('onglets')[o])}${nb[o] ? `<span class="pastille-petite">${nb[o]}</span>` : ''}
      </button>`).join('');
  }

  function ongletDemandes(etat) {
    const moi = etat.famille.find(f => f.prenom.toLowerCase() === prenom.toLowerCase());
    const maintenant = ouvertes(etat, 'maintenant').sort((a, b) => (b.urgent - a.urgent) || (new Date(a.date) - new Date(b.date)));
    const rappels = etat.demandes.filter(d => d.type === 'rappel' && Date.now() - new Date(d.date).getTime() < 86400000);
    const envies = ouvertes(etat, 'envie');
    const historique = etat.demandes.filter(d => d.type !== 'rappel' && (d.statut === 'fait' || d.statut === 'annule')).slice(0, 25);
    return `
      <section class="carte">
        <h2>📍 ${e(t('jeSuis'))} ${e(prenom)}</h2>
        <div class="choix-presence">${Object.keys(EMOJIS_PRESENCE).map(s => `
          <button class="bouton petit${moi && moi.statut === s ? ' principal' : ''}" data-presence="${s}">${EMOJIS_PRESENCE[s]} ${e(t('presences')[s])}</button>`).join('')}
        </div>
      </section>
      <section class="carte">
        <h2>🔔 ${e(t('maintenant'))}</h2>
        ${maintenant.length ? maintenant.map(d => ligne(d,
            (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('jArrive'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
          : vide(t('rienMaintenant'))}
      </section>
      ${rappels.length ? `<section class="carte">
        <h2>⏰ ${e(t('rappelsDuJour'))}</h2>
        ${rappels.map(d => ligne(d, d.statut === 'nouveau' ? bouton(d.id, 'fait', t('fait')) : '')).join('')}
      </section>` : ''}
      <section class="carte">
        <h2>⭐ ${e(t('plusTard'))} (${envies.length})</h2>
        ${envies.length ? envies.map(d => ligne(d,
            (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('cestNote'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
          : vide(t('listeVide'))}
      </section>
      <details class="carte">
        <summary><h2>🕘 ${e(t('historique'))}</h2></summary>
        ${historique.map(d => `<div class="ligne passee"><span class="mini">${App.visuel(d)}</span>
          <div class="texte"><strong>${e(App.libelle(d))}</strong>
          <small>${e(App.depuis(d.maj || d.date))} · ${e(t('statuts')[d.statut])}${d.par ? ' · ' + e(d.par) : ''}</small></div></div>`).join('')}
      </details>`;
  }

  function ongletCourses(etat) {
    const courses = ouvertes(etat, 'courses');
    return `
      <section class="carte">
        <h2>🛒 ${e(t('courses'))} (${courses.length})</h2>
        ${courses.length ? courses.map(d => ligne(d, bouton(d.id, 'fait', t('achete'), true))).join('') : vide(t('listeVide'))}
        <p><button class="bouton large" data-action="ajouter-courses">➕ ${e(t('ajouterCourses'))}</button></p>
      </section>
      <section class="carte">
        <h2>🚰 ${e(t('reserve'))}</h2>
        <div class="compteur">
          <button class="bouton" data-stock="-1">−</button><strong>${etat.stock}</strong><button class="bouton" data-stock="1">+</button>
        </div>
      </section>`;
  }

  function ongletMessages(etat) {
    const modeles = etat.catalogue.filter(i => i.type === 'message' && i.actif !== false);
    return `
      <section class="carte">
        <h2>💬 ${e(t('envoyerMessage'))}</h2>
        <div class="grille-petite">${modeles.map(i => `
          <button class="tuile-petite" data-message="${e(i.id)}">${App.visuel(i)}<span>${e(App.libelle(i))}</span></button>`).join('')}
        </div>
      </section>
      <section class="carte">
        <h2>📨 ${e(t('messagesEnvoyes'))}</h2>
        ${etat.messages.length ? etat.messages.map(m => `<div class="ligne"><span class="mini">${App.visuel(m)}</span>
          <div class="texte"><strong>${e(App.libelle(m))}</strong><small>${e(App.depuis(m.date))} · ${e(m.de || '')}</small></div>
          <div class="boutons"><span class="etiquette${m.lu ? ' verte' : ''}">${e(m.lu ? t('vuParLui') : t('pasEncoreVu'))}</span></div></div>`).join('')
          : vide(t('listeVide'))}
      </section>`;
  }

  function ongletPlus(etat) {
    const items = etat.catalogue.filter(i => i.type === filtreCatalogue);
    const liens = App.estDemo(config) ? '' : ['index.html', 'famille.html'].map((page, n) => {
      const lien = App.lienPartage(page, config);
      return `<p>${e(n ? t('lienFamille') : t('lienLui'))}</p>
        <div class="copie"><button class="bouton" data-partager="${e(lien)}">${e(t('partager'))}</button>
          <button class="bouton" data-copier="${e(lien)}">${e(t('copier'))}</button></div>`;
    }).join('');
    return `
      <section class="carte">
        <h2>🖼️ ${e(t('catalogueTitre'))}</h2>
        <p class="aide">${e(t('catalogueAide'))}</p>
        <div class="filtres">${Object.keys(t('types')).map(ty => `
          <button class="bouton petit${ty === filtreCatalogue ? ' principal' : ''}" data-filtre="${ty}">${e(t('types')[ty])}</button>`).join('')}
        </div>
        <div class="grille-petite">
          <button class="tuile-petite nouvelle" data-action="nouvelle-image"><span class="emoji">➕</span><span>${e(t('nouvelleImage'))}</span></button>
          ${items.map(i => `<button class="tuile-petite${i.actif === false ? ' masquee' : ''}${i.urgent ? ' urgente' : ''}" data-editer="${e(i.id)}">
            ${App.visuel(i)}<span>${e(App.libelle(i))}</span>${i.actif === false ? `<small>${e(t('masque'))}</small>` : ''}</button>`).join('')}
        </div>
      </section>
      <section class="carte">
        <h2>⏰ ${e(t('rappelsTitre'))}</h2>
        <p class="aide">${e(t('rappelsAide'))}</p>
        ${etat.rappels.map(r => `<div class="ligne${r.actif === false ? ' passee' : ''}"><span class="mini">${App.visuel(r)}</span>
          <div class="texte"><strong>${e(r.heure)} · ${e(App.libelle(r))}</strong><small>${e(texteJours(r.jours))}</small></div>
          <div class="boutons"><button class="bouton" data-rappel="${e(r.id)}">✏️</button></div></div>`).join('')}
        <p><button class="bouton large" data-action="nouveau-rappel">➕ ${e(t('nouveauRappel'))}</button></p>
      </section>
      <section class="carte">
        <h2>📲 ${e(t('alertes'))}</h2>
        <p>${e(t('alertesAide'))}</p>
        <div class="copie"><code>${e(etat.topic)}</code><button class="bouton" data-copier="${e(etat.topic)}">${e(t('copier'))}</button></div>
        ${liens ? `<h2>🔗 ${e(t('liens'))}</h2>${liens}` : ''}
        <p><button class="bouton" data-action="prenom">✏️ ${e(t('jeSuis'))} ${e(prenom)}</button></p>
        <p class="aide">${e(t('creditArasaac'))}</p>
      </section>`;
  }

  const texteJours = (jours) => (!jours || jours === 'tous') ? t('tousLesJours') : jours.split(',').map(j => j.trim()).join(' · ');

  function demanderPrenom() {
    saisiePrenom = true;
    onglets.innerHTML = '';
    ecran.innerHTML = `<section class="carte installation">
      <h2>👋 ${e(t('jeSuis'))}</h2>
      <label>${e(t('tonPrenom'))}<input id="prenom" type="text" autocomplete="given-name" value="${e(prenom)}"></label>
      <button class="bouton principal" id="ok-prenom">${e(t('enregistrer'))}</button></section>`;
    ecran.querySelector('#ok-prenom').onclick = () => {
      const v = ecran.querySelector('#prenom').value.trim();
      if (!v) return;
      prenom = v;
      saisiePrenom = false;
      App.ecrireLocal('maison.prenom', v);
      afficher(App.etat());
    };
  }

  // ---------------------------------------------------------------- Fenêtres (modales)

  function ouvrirModale(html, rafraichissable) {
    modale.innerHTML = `<div class="boite-modale"><button class="bouton petit fermer" data-fermer>✖ ${e(t('fermer'))}</button>${html}</div>`;
    modale.hidden = false;
    modale.dataset.rafraichir = rafraichissable ? '1' : '';
    document.body.classList.add('bloque');
  }
  function fermerModale() { modale.hidden = true; modale.innerHTML = ''; document.body.classList.remove('bloque'); }
  modale.addEventListener('click', (ev) => { if (ev.target === modale || ev.target.closest('[data-fermer]')) fermerModale(); });

  // Ajout aux courses depuis l'écran famille : la liste se met à jour pendant que la fenêtre est ouverte.
  function rafraichirModale() {
    const grille = modale.querySelector('#grille-courses');
    if (grille) grille.innerHTML = tuilesCourses(App.etat());
  }
  function tuilesCourses(etat) {
    const surLaListe = new Set(ouvertes(etat, 'courses').map(d => d.element));
    return etat.catalogue.filter(i => i.type === 'courses' && i.actif !== false).map(i => `
      <button class="tuile-petite${surLaListe.has(i.id) ? ' cochee' : ''}" data-ajouter="${e(i.id)}" ${surLaListe.has(i.id) ? 'disabled' : ''}>
        ${App.visuel(i)}<span>${e(App.libelle(i))}</span></button>`).join('');
  }

  // Choix de l'image : emoji seul, photo (appareil photo / galerie) ou pictogramme ARASAAC.
  function zoneImage(image) {
    return `<div class="zone-image" data-image="${e(image || '')}">
        <div class="apercu"></div>
        <div class="boutons-image">
          <label class="bouton petit">📷 ${e(t('photo'))}<input type="file" accept="image/*" data-champ="photo" hidden></label>
          <button type="button" class="bouton petit" data-champ="chercher">🔎 ${e(t('pictogramme'))}</button>
          <button type="button" class="bouton petit" data-champ="sans">✖ ${e(t('sansImage'))}</button>
        </div>
        <div class="recherche" hidden>
          <div class="copie"><input type="search" data-champ="mot" placeholder="${e(t('rechercheArasaac'))}">
            <button type="button" class="bouton petit" data-champ="lancer">${e(t('rechercher'))}</button></div>
          <div class="resultats"></div>
        </div>
      </div>`;
  }
  function brancherZoneImage(racine, champEmoji) {
    const zone = racine.querySelector('.zone-image');
    const apercu = () => {
      zone.querySelector('.apercu').innerHTML = App.visuel({ image: zone.dataset.image, emoji: champEmoji.value || '❔' });
    };
    apercu();
    champEmoji.addEventListener('input', apercu);
    zone.querySelector('[data-champ="photo"]').onchange = async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      zone.querySelector('.apercu').innerHTML = '<span class="emoji">⏳</span>';
      try { zone.dataset.image = await App.envoyerPhoto(f); } catch (err) { App.toast(t('photoTropLourde')); }
      apercu();
    };
    zone.querySelector('[data-champ="sans"]').onclick = () => { zone.dataset.image = ''; apercu(); };
    zone.querySelector('[data-champ="chercher"]').onclick = () => {
      const r = zone.querySelector('.recherche');
      r.hidden = !r.hidden;
      if (!r.hidden) zone.querySelector('[data-champ="mot"]').focus();
    };
    const lancer = async () => {
      const mot = zone.querySelector('[data-champ="mot"]').value.trim();
      const res = zone.querySelector('.resultats');
      if (!mot) return;
      res.innerHTML = '⏳';
      try {
        const r = await fetch(`https://api.arasaac.org/v1/pictograms/${App.langue() === 'en' ? 'en' : 'fr'}/search/${encodeURIComponent(mot)}`);
        const liste = r.ok ? await r.json() : [];
        res.innerHTML = liste.length ? liste.slice(0, 24).map(p => {
          const url = `https://static.arasaac.org/pictograms/${p._id}/${p._id}_300.png`;
          return `<button type="button" class="picto" data-url="${e(url)}"><img src="${e(url)}" alt="" loading="lazy"></button>`;
        }).join('') : e(t('aucunResultat'));
      } catch (err) { res.innerHTML = e(t('aucunResultat')); }
    };
    zone.querySelector('[data-champ="lancer"]').onclick = lancer;
    zone.querySelector('[data-champ="mot"]').onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); lancer(); } };
    zone.querySelector('.resultats').onclick = (ev) => {
      const p = ev.target.closest('.picto');
      if (!p) return;
      zone.dataset.image = p.dataset.url;
      zone.querySelector('.recherche').hidden = true;
      apercu();
    };
    return () => zone.dataset.image;
  }

  const idDepuis = (texte, prefixe) => (prefixe || '') + (String(texte).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'image') + '-' + Math.random().toString(36).slice(2, 6);

  function editerImage(item) {
    const nouveau = !item;
    item = item || { type: filtreCatalogue, cat: Object.keys(CATEGORIES)[0], emoji: '', image: '', fr: '', en: '', urgent: false, actif: true };
    ouvrirModale(`
      <h2>${nouveau ? '➕ ' + e(t('nouvelleImage')) : '✏️ ' + e(App.libelle(item))}</h2>
      <form class="formulaire" id="form-image">
        <label>${e(t('type'))}<select name="type">${Object.keys(t('types')).map(ty => `<option value="${ty}"${ty === item.type ? ' selected' : ''}>${e(t('types')[ty])}</option>`).join('')}</select></label>
        <label>${e(t('rubrique'))}<select name="cat">${Object.keys(CATEGORIES).map(c => `<option value="${c}"${c === item.cat ? ' selected' : ''}>${e(App.nomCategorie(c))}</option>`).join('')}</select></label>
        <label>${e(t('nomFr'))}<input name="fr" value="${e(item.fr)}" required></label>
        <label>${e(t('nomEn'))}<input name="en" value="${e(item.en)}"></label>
        <label>${e(t('emoji'))}<input name="emoji" value="${e(item.emoji)}" maxlength="8" class="champ-emoji"></label>
        <div class="label">${e(t('image'))}</div>
        ${zoneImage(item.image)}
        <label class="case"><input type="checkbox" name="urgent"${item.urgent ? ' checked' : ''}> ${e(t('urgent'))}</label>
        <label class="case"><input type="checkbox" name="actif"${item.actif !== false ? ' checked' : ''}> ${e(t('visible'))}</label>
        <button class="bouton principal" type="submit">💾 ${e(t('enregistrer'))}</button>
      </form>`);
    const form = modale.querySelector('#form-image');
    const image = brancherZoneImage(form, form.elements.emoji);
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const f = form.elements;
      if (!f.fr.value.trim()) return;
      App.agir({ action: 'catalogue', item: {
        id: item.id || idDepuis(f.fr.value), type: f.type.value, cat: f.cat.value, emoji: f.emoji.value.trim() || '❔', image: image(),
        fr: f.fr.value.trim(), en: f.en.value.trim() || f.fr.value.trim(), urgent: f.urgent.checked, actif: f.actif.checked,
      } });
      fermerModale();
    };
  }

  const JOURS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
  function editerRappel(r) {
    const nouveau = !r;
    r = r || { heure: '09:00', jours: 'tous', emoji: '💊', image: '', fr: '', en: '', actif: true };
    const jours = r.jours === 'tous' ? JOURS : r.jours.split(',').map(j => j.trim());
    ouvrirModale(`
      <h2>${nouveau ? '➕ ' + e(t('nouveauRappel')) : '✏️ ' + e(App.libelle(r))}</h2>
      <form class="formulaire" id="form-rappel">
        <label>${e(t('heure'))}<input type="time" name="heure" value="${e(r.heure)}" required></label>
        <div class="label">${e(t('jours'))}</div>
        <div class="jours">${JOURS.map(j => `<label class="jour"><input type="checkbox" name="jour" value="${j}"${jours.indexOf(j) >= 0 ? ' checked' : ''}><span>${e(t('nomsJours')[j])}</span></label>`).join('')}</div>
        <label>${e(t('nomFr'))}<input name="fr" value="${e(r.fr)}" required></label>
        <label>${e(t('nomEn'))}<input name="en" value="${e(r.en)}"></label>
        <label>${e(t('emoji'))}<input name="emoji" value="${e(r.emoji)}" maxlength="8" class="champ-emoji"></label>
        <div class="label">${e(t('image'))}</div>
        ${zoneImage(r.image)}
        <label class="case"><input type="checkbox" name="actif"${r.actif !== false ? ' checked' : ''}> ${e(t('visible'))}</label>
        <button class="bouton principal" type="submit">💾 ${e(t('enregistrer'))}</button>
        ${nouveau ? '' : `<button class="bouton danger" type="button" id="suppr-rappel">🗑️ ${e(t('supprimer'))}</button>`}
      </form>`);
    const form = modale.querySelector('#form-rappel');
    const image = brancherZoneImage(form, form.elements.emoji);
    form.onsubmit = (ev) => {
      ev.preventDefault();
      const f = form.elements;
      const coches = [...form.querySelectorAll('[name="jour"]:checked')].map(c => c.value);
      if (!f.fr.value.trim() || !coches.length) return;
      App.agir({ action: 'rappel', item: {
        id: r.id || 'r' + Math.random().toString(36).slice(2, 10).replace(/[^a-z0-9]/g, ''), heure: f.heure.value,
        jours: coches.length === 7 ? 'tous' : coches.join(','), emoji: f.emoji.value.trim() || '⏰', image: image(),
        fr: f.fr.value.trim(), en: f.en.value.trim() || f.fr.value.trim(), actif: f.actif.checked,
      } });
      fermerModale();
    };
    const suppr = modale.querySelector('#suppr-rappel');
    if (suppr) suppr.onclick = () => { App.agir({ action: 'supprimerRappel', id: r.id }); fermerModale(); };
  }

  // ---------------------------------------------------------------- Appuis

  onglets.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-onglet]');
    if (!b) return;
    onglet = b.dataset.onglet;
    App.ecrireLocal('maison.onglet', onglet);
    afficher(App.etat());
    window.scrollTo(0, 0);
  });

  document.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b || (!ecran.contains(b) && !modale.contains(b))) return;
    const etat = App.etat();
    const d = b.dataset;
    if (d.statut) return App.agir({ action: 'statut', id: d.id, statut: d.statut, par: prenom });
    if (d.presence) return App.agir({ action: 'presence', prenom, statut: d.presence });
    if (d.stock) return App.agir({ action: 'stock', delta: Number(d.stock) });
    if (d.message) {
      App.agir({ action: 'message', element: d.message, de: prenom });
      return App.toast('💬 ' + t('messageEnvoye'));
    }
    if (d.ajouter) { App.agir({ action: 'demande', element: d.ajouter, de: prenom }); return; }
    if (d.filtre) { filtreCatalogue = d.filtre; return afficher(etat); }
    if (d.editer) return editerImage(etat.catalogue.find(i => i.id === d.editer));
    if (d.rappel) return editerRappel(etat.rappels.find(r => r.id === d.rappel));
    if (d.action === 'nouvelle-image') return editerImage(null);
    if (d.action === 'nouveau-rappel') return editerRappel(null);
    if (d.action === 'prenom') return demanderPrenom();
    if (d.action === 'ajouter-courses') {
      return ouvrirModale(`<h2>➕ ${e(t('ajouterCourses'))}</h2><div class="grille-petite" id="grille-courses">${tuilesCourses(etat)}</div>`, true);
    }
    if (d.copier) {
      try { await navigator.clipboard.writeText(d.copier); b.textContent = t('copie'); } catch (err) { prompt('', d.copier); }
      return;
    }
    if (d.partager) {
      if (navigator.share) navigator.share({ url: d.partager }).catch(() => {});
      else prompt('', d.partager);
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
