// Écran de la famille : ses demandes, les courses, et les réglages (images, rappels, liens).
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
  if (onglet === 'messages') onglet = 'demandes'; // onglet retiré : la famille envoie ses messages par ses applis habituelles
  let filtreCatalogue = 'maintenant';
  let saisiePrenom = false; // pendant la saisie du prénom, le rafraîchissement automatique ne doit pas effacer le champ

  const ouverte = d => d.statut === 'nouveau' || d.statut === 'vu';
  const ouvertes = (etat, type) => etat.demandes.filter(d => d.type === type && ouverte(d));

  const categorie = (d) => d.cat || ((App.etat().catalogue.find(i => i.id === d.element) || {}).cat) || (d.type === 'envie' ? 'envies' : d.type === 'rappel' ? 'besoins' : '');
  const mini = (d) => `<span class="mini" data-cat="${e(categorie(d))}">${App.visuel(d)}</span>`;

  function ligne(d, boutons, options) {
    const o = options || {};
    const statut = d.statut === 'vu' || d.statut === 'fait'
      ? `<span class="puce ok">${e(t('statuts')[d.statut])}${d.par ? ' · ' + e(d.par) : ''}</span>`
      : `<span class="puce attente">${e(t('statuts').nouveau)}</span>`;
    return `<div class="ligne${d.urgent ? ' urgente' : ''}${o.compacte ? ' compacte' : ''} ${d.statut}">
      ${mini(d)}
      <div class="texte"><strong>${e(App.libelle(d))}</strong>
        <small>${e(App.depuis(d.date))}${d.de && d.de !== 'auto' ? ' · ' + e(d.de) : ''}</small>${o.sansStatut ? '' : statut}</div>
      <div class="boutons">${boutons}</div>
    </div>`;
  }
  const bouton = (id, statut, texte, principal) =>
    `<button class="bouton petit${principal ? ' principal' : ''}" data-id="${e(id)}" data-statut="${statut}">${e(texte)}</button>`;
  const vide = (texte) => `<p class="vide">${e(texte)}</p>`;
  const groupe = (titre, contenu, extra) => `<section class="groupe">
      <h2 class="titre-groupe">${e(titre)}${extra ? `<span class="compte">${extra}</span>` : ''}</h2>
      <div class="carte">${contenu}</div>
    </section>`;

  // ---------------------------------------------------------------- Affichage

  function afficher(etat, msg) {
    message.textContent = msg || (App.estDemo(config) ? t('modeEssai') : '');
    message.hidden = !message.textContent;
    dessinerBarre();
    if (saisiePrenom) return;
    if (!prenom) { onglets.innerHTML = ''; return demanderPrenom(); }
    dessinerOnglets(etat);
    const rendu = { demandes: ongletDemandes, courses: ongletCourses, agenda: ongletAgenda, plus: ongletPlus }[onglet] || ongletDemandes;
    ecran.innerHTML = rendu(etat);
    if (!modale.hidden && modale.dataset.rafraichir) rafraichirModale();
  }

  function dessinerBarre() {
    const titre = prenom && !saisiePrenom ? t('onglets')[onglet] : t('titreFamille');
    barre.innerHTML = `
      <div class="titres">
        <span class="sur-titre">${e(prenom ? t('bonjour', { prenom }) : t('titreFamille'))}</span>
        <h1 class="grand-titre">${e(titre)}</h1>
      </div>
      <div class="langues petit" role="group">
        <button data-langue="fr"${App.langue() === 'fr' ? ' class="actif"' : ''}>FR</button><button data-langue="en"${App.langue() === 'en' ? ' class="actif"' : ''}>EN</button>
      </div>`;
    barre.querySelectorAll('[data-langue]').forEach(b => { b.onclick = () => { App.changerLangue(b.dataset.langue); afficher(App.etat()); }; });
  }

  function dessinerOnglets(etat) {
    const nb = { demandes: ouvertes(etat, 'maintenant').length, courses: ouvertes(etat, 'courses').length };
    const icones = { demandes: 'cloche', courses: 'panier', agenda: 'calendrier', plus: 'reglages' };
    onglets.innerHTML = Object.keys(icones).map(o => `
      <button class="onglet${o === onglet ? ' actif' : ''}" data-onglet="${o}">
        ${icone(icones[o])}<span>${e(t('onglets')[o])}</span>${nb[o] ? `<span class="pastille-petite">${nb[o]}</span>` : ''}
      </button>`).join('');
  }

  function ongletDemandes(etat) {
    const moi = etat.famille.find(f => f.prenom.toLowerCase() === prenom.toLowerCase());
    const voyage = !!moi && moi.statut === 'absent'; // seul statut montré à Rikki : « en voyage », sinon rien
    const maintenant = ouvertes(etat, 'maintenant').sort((a, b) => (b.urgent - a.urgent) || (new Date(a.date) - new Date(b.date)));
    const rappels = etat.demandes.filter(d => d.type === 'rappel' && Date.now() - new Date(d.date).getTime() < 86400000);
    const envies = ouvertes(etat, 'envie');
    const historique = etat.demandes.filter(d => d.type !== 'rappel' && (d.statut === 'fait' || d.statut === 'annule')).slice(0, 25);
    const enAttente = maintenant.filter(d => d.statut === 'nouveau');
    const urgentes = enAttente.filter(d => d.urgent).length;
    const resume = enAttente.length
      ? `<div class="resume attente${urgentes ? ' urgent' : ''}">
          <span class="chiffre">${enAttente.length}</span>
          <span class="texte"><strong>${e(t(enAttente.length > 1 ? 'demandesEnAttente' : 'demandeEnAttente'))}</strong>
            <small>${e(urgentes ? t('dontUrgentes', { n: urgentes }) : App.libelle(enAttente[0]) + ' · ' + App.depuis(enAttente[0].date))}</small></span>
        </div>`
      : `<div class="resume calme">
          <span class="chiffre">${icone('check')}</span>
          <span class="texte"><strong>${e(t('toutCalme'))}</strong><small>${e(t('rienMaintenant'))}</small></span>
        </div>`;
    return resume + `
      <div class="choix-presence" role="group">
        <button class="puce-choix${voyage ? ' actif' : ''}" data-presence="${voyage ? 'maison' : 'absent'}" aria-pressed="${voyage}"><span>✈️</span>${e(t(voyage ? 'enVoyageOui' : 'enVoyageNon'))}</button>
      </div>
      ${groupe(t('maintenant'), maintenant.length ? maintenant.map(d => ligne(d,
          (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('jArrive'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
        : vide(t('rienMaintenant')))}
      ${rappels.length ? groupe(t('rappelsDuJour'), rappels.map(d => ligne(d, d.statut === 'nouveau' ? bouton(d.id, 'fait', t('fait')) : '')).join('')) : ''}
      ${groupe(t('plusTard'), envies.length ? envies.map(d => ligne(d,
          (d.statut === 'nouveau' ? bouton(d.id, 'vu', t('cestNote'), true) : '') + bouton(d.id, 'fait', t('fait')))).join('')
        : vide(t('listeVide')), envies.length || '')}
      <details class="groupe">
        <summary class="titre-groupe">${e(t('historique'))}</summary>
        <div class="carte">${historique.map(d => `<div class="ligne passee">${mini(d)}
          <div class="texte"><strong>${e(App.libelle(d))}</strong>
          <small>${e(App.depuis(d.maj || d.date))} · ${e(t('statuts')[d.statut])}${d.par ? ' · ' + e(d.par) : ''}</small></div></div>`).join('') || vide(t('listeVide'))}</div>
      </details>`;
  }

  // Onglet Agenda : seulement la vue de ses rendez-vous (8 jours). Le calendrier se relie depuis les réglages de son écran.
  function ongletAgenda(etat) {
    // Son prénom (réglage NOM du Sheet) ; « Il » est la valeur par défaut tant qu'il n'a pas été renseigné.
    const nom = etat.nom && etat.nom !== 'Il' ? etat.nom : '';
    const titre = nom ? t('agendaDe', { nom }) : t('sonCalendrier');
    if (!etat.agendaLien) return `<div class="resume non-relie"><span class="chiffre">📅</span>
        <span class="texte"><strong>${e(titre)}</strong><small>${e(t('pasEncoreRelie'))}</small></span></div>`;
    return groupe(titre, listeAgenda(etat));
  }

  // Ce qu'il voit aussi sur son écran (aujourd'hui et demain), ici sur 8 jours.
  function listeAgenda(etat) {
    const jours = App.joursRdv(etat.agenda);
    if (!jours.length) return vide(t('agendaVide'));
    return jours.map(j => `<h3 class="jour-famille">${e(j.titre)}</h3>` + j.rdv.map(r => `<div class="ligne compacte${!r.journee && new Date(r.fin) < new Date() ? ' passee' : ''}">
        <span class="mini">${App.emojiRdv(r.titre)}</span>
        <div class="texte"><strong>${e(r.titre)}</strong><small>${e(App.heureRdv(r))}${r.lieu ? ' · ' + e(r.lieu) : ''}</small></div>
      </div>`).join('')).join('');
  }

  function ongletCourses(etat) {
    const courses = ouvertes(etat, 'courses');
    return `
      ${groupe(t('aAcheter'), (courses.length ? courses.map(d => ligne(d, bouton(d.id, 'fait', t('achete'), true), { compacte: true, sansStatut: true })).join('') : vide(t('listeVide'))) +
        `<button class="ligne-action" data-action="ajouter-courses">${icone('plus')}${e(t('ajouterCourses'))}</button>`, courses.length || '')}
      ${groupe(t('reserve'), `<div class="compteur">
          <span class="mini" data-cat="boire">🚰</span>
          <div class="pas-a-pas">
            <button class="bouton rond-petit" data-stock="-1" aria-label="−">${icone('moins')}</button><strong>${etat.stock}</strong><button class="bouton rond-petit" data-stock="1" aria-label="+">${icone('plus')}</button>
          </div>
        </div>`)}`;
  }

  function ongletPlus(etat) {
    const items = etat.catalogue.filter(i => i.type === filtreCatalogue);
    const liens = App.estDemo(config) ? '' : ['index.html', 'famille.html'].map((page, n) => {
      const lien = App.lienPartage(page, config);
      return `<div class="ligne">
          <span class="mini">${icone(n ? 'personne' : 'telephone')}</span>
          <div class="texte"><strong>${e(n ? t('lienFamille') : t('lienLui'))}</strong></div>
          <div class="boutons">
            <button class="bouton petit" data-copier="${e(lien)}" aria-label="${e(t('copier'))}">${icone('copier')}</button>
            <button class="bouton petit" data-partager="${e(lien)}" aria-label="${e(t('partager'))}">${icone('partager')}</button>
            <button class="bouton petit principal" data-qr="${e(page)}">${icone('qr')}QR</button>
          </div></div>`;
    }).join('');
    return `
      <section class="groupe">
        <h2 class="titre-groupe">${e(t('catalogueTitre'))}</h2>
        <p class="aide">${e(t('catalogueAide'))}</p>
        <div class="segments" role="group">${Object.keys(t('types')).map(ty => `
          <button class="${ty === filtreCatalogue ? 'actif' : ''}" data-filtre="${ty}">${e(t('types')[ty])}</button>`).join('')}
        </div>
        <div class="grille-petite">
          <button class="tuile-petite nouvelle" data-action="nouvelle-image"><span class="mini">${icone('plus')}</span><span>${e(t('nouvelleImage'))}</span></button>
          ${items.map(i => `<button class="tuile-petite${i.actif === false ? ' masquee' : ''}${i.urgent ? ' urgente' : ''}" data-editer="${e(i.id)}">
            <span class="mini" data-cat="${e(i.cat)}">${App.visuel(i)}</span><span>${e(App.libelle(i))}</span>${i.actif === false ? `<small>${e(t('masque'))}</small>` : ''}</button>`).join('')}
        </div>
      </section>
      <section class="groupe">
        <h2 class="titre-groupe">${e(t('rappelsTitre'))}</h2>
        <p class="aide">${e(t('rappelsAide'))}</p>
        <div class="carte">
          ${etat.rappels.map(r => `<button class="ligne ligne-bouton${r.actif === false ? ' passee' : ''}" data-rappel="${e(r.id)}">
            <span class="mini" data-cat="besoins">${App.visuel(r)}</span>
            <span class="texte"><strong><span class="heure-rappel">${e(r.heure)}</span>${e(App.libelle(r))}</strong><small>${e(texteJours(r.jours))}</small></span>
            ${icone('crayon', 'discret')}</button>`).join('')}
          <button class="ligne-action" data-action="nouveau-rappel">${icone('plus')}${e(t('nouveauRappel'))}</button>
        </div>
      </section>
      ${groupe(t('push'), blocPush(etat))}
      ${groupe(t('alertes'), `<p class="aide dans-carte">${e(t('alertesAide'))}</p>
        <div class="copie"><code>${e(etat.topic)}</code><button class="bouton petit" data-copier="${e(etat.topic)}">${icone('copier')}${e(t('copier'))}</button></div>
        ${etat.topic ? `<div class="copie"><a class="bouton petit principal" href="${e(lienNtfy(etat))}">${e(t('ntfyOuvrir'))}</a><button class="bouton petit" data-qr-ntfy="1">${icone('qr')}QR</button></div>` : ''}`)}
      ${liens ? groupe(t('liens'), liens) : ''}
      ${groupe(t('reglages'), `<button class="ligne ligne-bouton" data-action="prenom">
          <span class="mini">${icone('personne')}</span><span class="texte"><strong>${e(prenom)}</strong><small>${e(t('jeSuis'))}</small></span>${icone('crayon', 'discret')}</button>`)}
      <p class="aide credit">${e(t('creditArasaac'))}</p>`;
  }

  // Notifications Firebase : l'état dépend de l'appareil (installé sur l'écran d'accueil, autorisation donnée).
  let pushEnCours = false;
  function blocPush(etat) {
    const p = Push.etat();
    const aide = (texte) => `<p class="aide dans-carte">${e(texte)}</p>`;
    let html = aide(t('pushAide', { nom: etat.nom || 'Rikki' }));
    if (p === 'installer') html += aide(t('pushInstaller'));
    else if (p === 'impossible') html += aide(t('pushImpossible'));
    else if (p === 'refuse') html += aide(t('pushRefuse'));
    else if (p === 'actif') html += `<p class="aide dans-carte"><strong>${e(t('pushActif'))}</strong></p>
      <div class="copie"><button class="bouton petit principal" data-action="push-tester">${e(t('pushTester'))}</button>
      <button class="bouton petit" data-action="push-couper">${e(t('pushCouper'))}</button></div>`;
    else html += `<div class="copie"><button class="bouton principal" data-action="push-activer" ${pushEnCours ? 'disabled' : ''}>${e(t(pushEnCours ? 'pushEnCours' : 'pushActiver'))}</button></div>`;
    if (!etat.push && !App.estDemo(config)) html += aide(t('pushServeur'));
    if (etat.abonnes.length) html += aide(t('pushInscrits', { liste: etat.abonnes.map(a => a.prenom + (a.appareil ? ' (' + a.appareil + ')' : '')).join(', ') }));
    return html;
  }
  async function actionPush(quoi) {
    pushEnCours = true;
    afficher(App.etat());
    try {
      if (quoi === 'push-activer') await Push.activer(prenom);
      else if (quoi === 'push-tester') await Push.tester(prenom);
      else await Push.desactiver();
    } catch (err) {
      App.toast(t('pushErreur'));
    }
    pushEnCours = false;
    afficher(App.etat());
  }

  const texteJours = (jours) => (!jours || jours === 'tous') ? t('tousLesJours') : jours.split(',').map(j => j.trim()).join(' · ');

  function demanderPrenom() {
    saisiePrenom = true;
    onglets.innerHTML = '';
    dessinerBarre();
    ecran.innerHTML = `<section class="carte installation">
      <h2>${e(t('jeSuis'))}</h2>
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
    modale.innerHTML = `<div class="boite-modale"><div class="poignee"></div><button class="rond fermer" data-fermer aria-label="${e(t('fermer'))}">${icone('fermer')}</button>${html}</div>`;
    modale.hidden = false;
    modale.dataset.rafraichir = rafraichissable ? '1' : '';
    document.body.classList.add('bloque');
  }
  function fermerModale() { modale.hidden = true; modale.innerHTML = ''; document.body.classList.remove('bloque'); }
  modale.addEventListener('click', (ev) => { if (ev.target === modale || ev.target.closest('[data-fermer]')) fermerModale(); });

  // QR code d'invitation : il contient le lien complet (adresse du serveur + clé), comme le bouton Partager.
  function montrerQr(page) {
    const pourLui = page === 'index.html';
    const etat = App.etat();
    const affiche = App.lienPartage('affiche.html', config) + '&p=' + (pourLui ? 'lui' : 'famille')
      + '&n=' + encodeURIComponent(etat.nom || '');
    ouvrirModale(`<h2>${e(t(pourLui ? 'qrLui' : 'qrFamille'))}</h2>
      ${svgQr(App.lienPartage(page, config))}
      <p class="aide">${e(t('qrAide'))}</p>
      <p class="aide">${e(t('qrEnsuite'))}</p>
      <p class="aide">${e(t('qrAttention'))}</p>
      <a class="bouton principal lien-affiche" href="${e(affiche)}" target="_blank" rel="noopener">${icone('image')}${e(t('qrAffiche'))}</a>`);
  }

  // Abonnement ntfy en un geste : lien ntfy:// (documenté pour Android, à essayer sur iPhone), le canal reste copiable.
  function lienNtfy(etat) { return `ntfy://ntfy.sh/${encodeURIComponent(etat.topic)}?display=${encodeURIComponent(etat.nom || 'Rikki')}`; }
  function montrerQrNtfy() {
    const etat = App.etat();
    ouvrirModale(`<h2>${e(t('ntfyTitre'))}</h2>
      ${svgQr(lienNtfy(etat))}
      <p class="aide">${e(t('ntfyAide'))}</p>
      <div class="copie"><code>${e(etat.topic)}</code><button class="bouton petit" data-copier="${e(etat.topic)}">${icone('copier')}${e(t('copier'))}</button></div>`);
  }

  // Ajout aux courses depuis l'écran famille : la liste se met à jour pendant que la fenêtre est ouverte.
  function rafraichirModale() {
    const grille = modale.querySelector('#grille-courses');
    if (grille) grille.innerHTML = tuilesCourses(App.etat());
  }
  function tuilesCourses(etat) {
    const surLaListe = new Set(ouvertes(etat, 'courses').map(d => d.element));
    return etat.catalogue.filter(i => i.type === 'courses' && i.actif !== false).map(i => `
      <button class="tuile-petite${surLaListe.has(i.id) ? ' cochee' : ''}" data-ajouter="${e(i.id)}" ${surLaListe.has(i.id) ? 'disabled' : ''}>
        <span class="mini" data-cat="${e(i.cat)}">${App.visuel(i)}</span><span>${e(App.libelle(i))}</span></button>`).join('');
  }

  // Choix de l'image : emoji seul, photo (appareil photo / galerie) ou pictogramme ARASAAC.
  function zoneImage(image) {
    return `<div class="zone-image" data-image="${e(image || '')}">
        <div class="apercu"></div>
        <div class="boutons-image">
          <label class="bouton petit">${icone('photo')}${e(t('photo'))}<input type="file" accept="image/*" data-champ="photo" hidden></label>
          <button type="button" class="bouton petit" data-champ="chercher">${icone('chercher')}${e(t('pictogramme'))}</button>
          <button type="button" class="bouton petit" data-champ="sans">${icone('fermer')}${e(t('sansImage'))}</button>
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
      zone.querySelector('.apercu').innerHTML = '<span class="chargement"></span>';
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
      res.innerHTML = '<span class="chargement"></span>';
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
      <h2>${nouveau ? e(t('nouvelleImage')) : e(App.libelle(item))}</h2>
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
        <button class="bouton principal" type="submit">${e(t('enregistrer'))}</button>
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
      <h2>${nouveau ? e(t('nouveauRappel')) : e(App.libelle(r))}</h2>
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
        <button class="bouton principal" type="submit">${e(t('enregistrer'))}</button>
        ${nouveau ? '' : `<button class="bouton danger" type="button" id="suppr-rappel">${icone('corbeille')}${e(t('supprimer'))}</button>`}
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
    if (d.ajouter) { App.agir({ action: 'demande', element: d.ajouter, de: prenom }); return; }
    if (d.filtre) { filtreCatalogue = d.filtre; return afficher(etat); }
    if (d.editer) return editerImage(etat.catalogue.find(i => i.id === d.editer));
    if (d.rappel) return editerRappel(etat.rappels.find(r => r.id === d.rappel));
    if (d.action === 'nouvelle-image') return editerImage(null);
    if (d.action === 'nouveau-rappel') return editerRappel(null);
    if (d.action === 'prenom') return demanderPrenom();
    if (/^push-/.test(d.action || '')) return actionPush(d.action);
    if (d.action === 'ajouter-courses') {
      return ouvrirModale(`<h2>${e(t('ajouterCourses'))}</h2><div class="grille-petite" id="grille-courses">${tuilesCourses(etat)}</div>`, true);
    }
    if (d.qr) return montrerQr(d.qr);
    if (d.qrNtfy) return montrerQrNtfy();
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
    if (prenom) Push.entretenir(prenom);
  }
  if (config) lancer(config);
  else ecranInstallation(ecran, lancer);
  App.enregistrerServiceWorker();
})();
