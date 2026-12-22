// Affiche A4 à imprimer (et à encadrer) avec le QR code d'invitation.
// affiche.html?p=lui|famille&s=<adresse>&k=<clé>&n=<son prénom>&c=<canal ntfy>
// Ouverte depuis l'écran famille (Plus → QR → Affiche A4) : le lien du QR est donc toujours le bon.
(() => {
  const q = new URLSearchParams(location.search);
  const pourLui = q.get('p') !== 'famille';
  const nom = (q.get('n') || '').trim();
  const canal = (q.get('c') || '').trim();
  let s = q.get('s'), k = q.get('k') || '';
  if (!s) { try { const cfg = JSON.parse(localStorage.getItem('maison.config')); if (cfg) { s = cfg.s; k = cfg.k || ''; } } catch (e) { /* rien */ } }

  const e = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const base = location.href.replace(/[^/]*([?#].*)?$/, '');
  const lien = s ? base + (pourLui ? 'index.html' : 'famille.html') + '?s=' + encodeURIComponent(s) + '&k=' + encodeURIComponent(k) : '';

  const ICONES = {
    photo: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    doigt: '<path d="M18 11V6a2 2 0 0 0-4 0v1"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.83L7 15"/>',
    partager: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  };
  const pastille = (n, ic) => `<span class="pastille"><b>${n}</b><svg viewBox="0 0 24 24">${ICONES[ic]}</svg></span>`;

  const T = pourLui ? {
    lang: 'en', titreOnglet: 'Home help',
    titre: 'Home help',
    sous: 'Touch a picture, and the family knows.',
    etapes: ['Open the <strong>Camera</strong>', 'Point it at the code, <strong>tap the link</strong>', '<strong>Share</strong> → <strong>Add to Home Screen</strong>'],
    note: '',
    dedicace: 'With love, from all the family ❤️',
    discret: '',
    imprimer: '🖨️ Print',
    astuce: 'Print on A4, scale 100 %. On iPhone or iPad: Share → Print. You can change the line at the bottom: just tap it.',
  } : {
    lang: 'fr', titreOnglet: 'Affiche famille',
    titre: nom ? 'L\'appli de ' + nom : 'Rejoindre la famille',
    sous: 'Ses demandes, les courses et ses messages, directement sur votre iPhone.',
    etapes: ['Ouvrez l\'<strong>appareil photo</strong>', 'Visez le code, <strong>touchez le lien</strong>', '<strong>Partager</strong> → <strong>Sur l\'écran d\'accueil</strong>'],
    note: canal ? `🔔 Pour être prévenu : installez l'appli gratuite <strong>ntfy</strong> (App Store), touchez <strong>+</strong> et abonnez-vous au canal <code>${e(canal)}</code>.` : '',
    dedicace: '',
    discret: 'Ce code donne accès à l\'appli : il est réservé à la famille.',
    imprimer: '🖨️ Imprimer',
    astuce: 'Imprimer en A4, échelle 100 %. Sur iPhone ou iPad : Partager → Imprimer. Touchez le bas de l\'affiche pour y écrire un petit mot.',
  };

  document.documentElement.lang = T.lang;
  document.title = T.titreOnglet;
  document.body.classList.add(pourLui ? 'vert' : 'bleu');
  document.getElementById('imprimer').textContent = T.imprimer;
  document.getElementById('astuce').textContent = T.astuce;
  document.getElementById('imprimer').onclick = () => window.print();

  const feuille = document.getElementById('feuille');
  feuille.innerHTML = !lien ? `<h1>Lien manquant</h1><p class="sous-titre">Ouvrez cette affiche depuis l'écran famille : Plus → Liens à partager → QR → Affiche A4.</p>` : `
    <img class="icone" src="${pourLui ? 'icone-lui-512.png' : 'icone-famille-512.png'}" alt="">
    <h1>${e(T.titre)}</h1>
    <p class="sous-titre">${e(T.sous)}</p>
    <div class="carte-qr">${svgQr(lien)}</div>
    <ol class="etapes">${T.etapes.map((txt, i) => `<li>${pastille(i + 1, ['photo', 'doigt', 'partager'][i])}<span>${txt}</span></li>`).join('')}</ol>
    ${T.note ? `<p class="note">${T.note}</p>` : ''}
    <p class="dedicace" contenteditable="true" spellcheck="false" data-vide="${e(pourLui ? 'Tap to write a few words' : 'Touchez pour écrire un petit mot')}">${e(T.dedicace)}</p>
    ${T.discret ? `<p class="discret">${e(T.discret)}</p>` : ''}`;

  // À l'écran, la feuille rétrécit pour tenir dans la largeur (téléphone compris). À l'impression : taille réelle.
  function ajuster() {
    const largeur = document.querySelector('.scene').clientWidth - 32;
    feuille.style.setProperty('--zoom', Math.min(1, largeur / (210 * 96 / 25.4)).toFixed(3));
  }
  ajuster();
  window.addEventListener('resize', ajuster);
})();
