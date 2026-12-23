// Affiche A4 à imprimer (et à encadrer) avec le QR code d'invitation.
// affiche.html?p=lui|famille&s=<adresse>&k=<clé>&n=<son prénom>[&t=<titre>]  (titre par défaut : « <prénom> Access »)
// Ouverte depuis l'écran famille (Plus → QR → Affiche A4) : le lien du QR est donc toujours le bon.
(() => {
  const q = new URLSearchParams(location.search);
  const pourLui = q.get('p') !== 'famille';
  const nom = (q.get('n') || '').trim();
  let s = q.get('s'), k = q.get('k') || '';
  if (!s) { try { const cfg = JSON.parse(localStorage.getItem('maison.config')); if (cfg) { s = cfg.s; k = cfg.k || ''; } } catch (e) { /* rien */ } }

  const e = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));
  const base = location.href.replace(/[^/]*([?#].*)?$/, '');
  const lien = s ? base + (pourLui ? 'index.html' : 'famille.html') + '?s=' + encodeURIComponent(s) + '&k=' + encodeURIComponent(k) : '';

  const titre = (q.get('t') || '').trim() || (nom ? nom + ' Access' : 'Home help');
  // Affiche épurée : le nom, le QR code, un petit mot. Pas de mode d'emploi.
  const T = pourLui ? {
    lang: 'en', titreOnglet: titre, etiquette: nom ? 'For ' + nom : 'Personal',
    dedicace: 'With love, from all the family ❤️',
    imprimer: '🖨️ Print',
    astuce: 'Print on A4, scale 100 %. On iPhone or iPad: Share → Print. Tap the line at the bottom to change it.',
  } : {
    lang: 'fr', titreOnglet: titre + ' · Famille', etiquette: 'Famille',
    dedicace: nom ? 'Pour rester tout près de ' + nom + ' ❤️' : 'Pour rester tout près ❤️',
    imprimer: '🖨️ Imprimer',
    astuce: 'Imprimer en A4, échelle 100 %. Sur iPhone ou iPad : Partager → Imprimer. Touchez le bas de l\'affiche pour y écrire un petit mot.',
  };

  document.documentElement.lang = T.lang;
  document.title = T.titreOnglet;
  document.body.classList.add(pourLui ? 'vert' : 'bleu');
  document.getElementById('imprimer').textContent = T.imprimer;
  document.getElementById('astuce').textContent = T.astuce;
  document.getElementById('imprimer').onclick = () => window.print();

  // Affiche famille seulement : comment installer l'appli sur son téléphone, iPhone à gauche, Android à droite.
  function etapes() {
    const col = (titre, liste) => `<div class="colonne"><h2>${titre}</h2><ol>${liste.map(x => `<li>${x}</li>`).join('')}</ol></div>`;
    return `<div class="etapes">
      ${col('iPhone / iPad', ['Visez le QR code avec l\'appareil photo', 'Touchez le lien : la page s\'ouvre dans <b>Safari</b>', 'Touchez <b>Partager</b> (carré avec une flèche vers le haut), puis <b>Sur l\'écran d\'accueil</b>', 'Ouvrez l\'appli depuis sa nouvelle icône'])}
      ${col('Android', ['Visez le QR code avec l\'appareil photo', 'Touchez le lien : la page s\'ouvre dans <b>Chrome</b>', 'Touchez les <b>3 petits points</b> en haut à droite, puis <b>Ajouter à l\'écran d\'accueil</b>', 'Ouvrez l\'appli depuis sa nouvelle icône'])}
    </div>`;
  }

  const feuille = document.getElementById('feuille');
  if (!pourLui) feuille.classList.add('avec-etapes');
  feuille.innerHTML = !lien ? `<h1>Lien manquant</h1><p class="sous-titre">Ouvrez cette affiche depuis l'écran famille : Plus → Liens à partager → QR → Affiche A4.</p>` : `
    <img class="icone" src="${pourLui ? 'icone-lui-512.png' : 'icone-famille-512.png'}" alt="">
    <h1>${e(titre)}</h1>
    <p class="etiquette">${e(T.etiquette)}</p>
    <div class="carte-qr">${svgQr(lien)}</div>${pourLui ? '' : etapes()}
    <p class="dedicace" contenteditable="true" spellcheck="false" data-vide="${e(pourLui ? 'Tap to write a few words' : 'Touchez pour écrire un petit mot')}">${e(T.dedicace)}</p>`;

  // À l'écran, la feuille rétrécit pour tenir dans la largeur (téléphone compris). À l'impression : taille réelle.
  function ajuster() {
    const largeur = document.querySelector('.scene').clientWidth - 32;
    feuille.style.setProperty('--zoom', Math.min(1, largeur / (210 * 96 / 25.4)).toFixed(3));
  }
  ajuster();
  window.addEventListener('resize', ajuster);
})();
