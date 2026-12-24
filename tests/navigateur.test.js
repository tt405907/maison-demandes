// Parcours complet dans un vrai navigateur, en mode essai (le vrai Code.gs tourne dans la page).
// Lancer : node tests/navigateur.test.js <dossier-captures>   (nécessite playwright-core et Microsoft Edge)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const racine = path.join(__dirname, '..');
const sortie = process.argv[2] || path.join(__dirname, 'captures');
fs.mkdirSync(sortie, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.gs': 'text/plain' };
const serveur = http.createServer((req, res) => {
  const f = path.join(racine, decodeURIComponent(req.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  fs.readFile(f, (err, d) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); res.end(d); });
}).listen(8765);

const attendre = (ms) => new Promise(r => setTimeout(r, ms));
const verifier = (cond, texte) => { if (!cond) throw new Error('ÉCHEC : ' + texte); console.log('✓ ' + texte); };

(async () => {
  const nav = await chromium.launch({ channel: 'msedge' });
  const erreurs = [];
  const ctx = await nav.newContext({ viewport: { width: 1024, height: 1366 }, hasTouch: true, locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const ouvrir = async (page, taille) => {
    const p = await ctx.newPage();
    p.on('pageerror', e => erreurs.push(page + ' : ' + e.message));
    if (taille) await p.setViewportSize(taille);
    await p.goto('http://localhost:8765/' + page + '?s=demo');
    return p;
  };

  // --- Lui : me coucher, la bonbonne, du bacon
  const lui = await ouvrir('index.html');
  await lui.waitForSelector('[data-maintenant="coucher"]');
  await lui.click('[data-maintenant="coucher"]');
  verifier(await lui.isVisible('#confirmation .titre-ok'), 'lui : confirmation après « me coucher »');
  await lui.click('#c-ok');
  await attendre(800);
  await lui.click('[data-maintenant="bonbonne"]');
  await lui.waitForSelector('#toast:not([hidden])');
  verifier((await lui.textContent('#toast')).length > 0, 'lui : notification (simulée) envoyée pour la bonbonne');
  await lui.click('#c-ok');
  await attendre(800);
  await lui.click('[data-onglet="courses"]');
  await attendre(800);
  await lui.click('[data-liste="bacon"]');
  await attendre(500);

  // --- Famille (iPhone) : compte, présence, j'arrive, message, réserve, courses, image, rappel
  const fam = await ouvrir('famille.html', { width: 390, height: 844 });
  const taperCode = async (code) => { for (const c of code) await fam.click(`[data-chiffre="${c}"]`); };
  await fam.waitForSelector('[data-compte="Essai"]');
  verifier(true, 'famille : « Qui es-tu ? » liste les comptes déjà inscrits');
  await fam.screenshot({ path: sortie + '/famille-connexion.png' });
  await fam.click('[data-connexion="nouveau"]');
  await fam.fill('#nouveau-prenom', 'essai');
  await fam.click('[data-connexion="prenom-ok"]');
  verifier((await fam.textContent('.erreur-connexion')).includes('déjà inscrit'), 'famille : prénom déjà pris refusé (majuscules ignorées)');
  await fam.fill('#nouveau-prenom', 'Marie');
  await fam.click('[data-connexion="prenom-ok"]');
  await taperCode('1234');
  await taperCode('9999');
  verifier((await fam.textContent('.erreur-connexion')).includes('pas pareils'), 'famille : les deux codes doivent être pareils');
  await taperCode('1234');
  await fam.screenshot({ path: sortie + '/famille-code.png' });
  await taperCode('1234');
  await fam.waitForSelector('[data-presence="absent"]');
  verifier((await fam.textContent('.sur-titre')).includes('Marie'), 'famille : compte « Marie » créé et connecté');
  await fam.click('[data-presence="absent"]');
  await fam.click('[data-statut="vu"]');
  await attendre(500);
  await fam.screenshot({ path: sortie + '/famille-demandes.png', fullPage: true });

  await fam.click('[data-onglet="courses"]');
  const stockAvant = Number(await fam.textContent('.compteur strong'));
  await fam.click('[data-stock="1"]');
  await attendre(500);
  verifier(Number(await fam.textContent('.compteur strong')) === stockAvant + 1, 'famille : réserve de bonbonnes +1');
  verifier(await fam.isVisible('text=Bonbonne d\'eau'), 'famille : bonbonne ajoutée seule aux courses (réserve basse)');
  await fam.click('[data-action="ajouter-courses"]');
  await fam.click('[data-ajouter="baguette"]');
  await attendre(500);
  await fam.click('[data-fermer]');
  verifier(await fam.isVisible('text=Baguette'), 'famille : baguette ajoutée aux courses');
  await fam.screenshot({ path: sortie + '/famille-courses.png', fullPage: true });

  await fam.click('[data-onglet="plus"]');
  await fam.click('[data-editer="coucher"]');
  await fam.fill('[name="fr"]', 'Mon lit');
  await fam.click('[data-champ="chercher"]');
  await fam.fill('[data-champ="mot"]', 'lit');
  await fam.click('[data-champ="lancer"]');
  let picto = false;
  try { await fam.waitForSelector('.picto', { timeout: 8000 }); picto = true; } catch (e) { console.log('  (ARASAAC injoignable : pictogramme non testé)'); }
  if (picto) { await fam.click('.picto'); }
  await fam.screenshot({ path: sortie + '/famille-editer-image.png' });
  await fam.click('#form-image [type="submit"]');
  await attendre(500);
  verifier(await fam.isVisible('[data-editer="coucher"] >> text=Mon lit'), 'famille : image renommée');

  const heure = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date());
  await fam.click('[data-action="nouveau-rappel"]');
  await fam.fill('[name="heure"]', heure);
  await fam.fill('#form-rappel [name="fr"]', 'Médicaments');
  await fam.fill('#form-rappel [name="en"]', 'Medicine');
  await fam.click('#form-rappel [type="submit"]');
  await attendre(500);
  verifier(await fam.isVisible('text=Médicaments'), 'famille : rappel créé');
  await fam.screenshot({ path: sortie + '/famille-plus.png', fullPage: true });
  verifier(!(await fam.isVisible('text=ntfy')), 'famille : plus de bloc ntfy');
  verifier(await fam.isVisible('text=Inscrits : Essai (Démo)'), 'famille : appareils inscrits aux notifications listés');

  // Changer de compte, puis revenir avec le code
  await fam.click('[data-action="changer-compte"]');
  await fam.waitForSelector('[data-compte="Marie"]');
  verifier(await fam.isVisible('[data-compte="Essai"]'), 'famille : après « Changer de compte », la liste montre tous les inscrits');
  await fam.click('[data-connexion="nouveau"]');
  await fam.screenshot({ path: sortie + '/famille-nouveau-compte.png' });
  await fam.selectOption('#choix-compte', 'Marie');
  await fam.waitForSelector('[data-chiffre="0"]');
  verifier((await fam.textContent('.connexion h2')).includes('Marie'), 'famille : le menu des inscrits mène au code de la personne choisie');
  await taperCode('0000');
  await fam.waitForSelector('.erreur-connexion');
  verifier((await fam.textContent('.erreur-connexion')).includes('pas le bon code'), 'famille : mauvais code refusé');
  await taperCode('1234');
  await fam.waitForSelector('[data-onglet="plus"]');
  verifier((await fam.textContent('.sur-titre')).includes('Marie'), 'famille : reconnectée avec le bon code');

  // --- Lui : le rappel puis le message s'affichent en grand
  await lui.reload();
  await lui.waitForSelector('#annonce:not([hidden])');
  verifier((await lui.textContent('#annonce')).includes('Medicine'), 'lui : rappel « Medicine » affiché en grand');
  await lui.screenshot({ path: sortie + '/lui-rappel.png' });
  await lui.click('#a-ok');
  await attendre(500);
  verifier(await lui.isHidden('#annonce'), 'lui : annonce fermée après OK');
  verifier((await lui.textContent('.presences')).includes('Travelling'), 'lui : Marie affichée « Travelling »');
  verifier((await lui.textContent('.statuts')).includes('Marie is coming'), 'lui : « Marie is coming » pour « me coucher »');
  if (picto) verifier(await lui.isVisible('[data-maintenant="coucher"] img.visuel'), 'lui : « me coucher » montre le pictogramme');
  await lui.screenshot({ path: sortie + '/lui-accueil.png', fullPage: true });

  // --- Lui : photo pour plus tard
  await lui.click('[data-onglet="plustard"]');
  await lui.setInputFiles('#photo-envie', path.join(racine, 'icone-lui-512.png'));
  await lui.waitForSelector('#confirmation:not([hidden]) img.visuel');
  verifier(true, 'lui : photo prise → confirmation avec la photo');
  await lui.click('#c-ok');
  await lui.click('[data-liste="mer"]');
  await attendre(800);
  await lui.screenshot({ path: sortie + '/lui-plus-tard.png', fullPage: true });

  // --- Taille du texte
  await lui.click('[data-onglet="accueil"]');
  await lui.click('#b-taille');
  await lui.screenshot({ path: sortie + '/lui-grande-taille.png' });

  // --- Famille : photo reçue, message vu, rappel fait
  await fam.reload();
  await fam.click('[data-onglet="demandes"]');
  verifier(await fam.isVisible('.ligne img.visuel'), 'famille : la photo de l\'envie est visible');
  verifier((await fam.textContent('body')).includes('Médicaments'), 'famille : rappel du jour listé');
  verifier(!(await fam.$('[data-onglet="messages"]')), 'famille : plus d\'onglet Messages');

  // --- Téléphone de lui (petit écran)
  const tel = await ouvrir('index.html', { width: 390, height: 844 });
  await tel.waitForSelector('[data-maintenant="coucher"]');
  await tel.screenshot({ path: sortie + '/lui-iphone.png' });

  await fam.emulateMedia({ colorScheme: 'dark' });
  await fam.click('[data-onglet="demandes"]');
  await fam.screenshot({ path: sortie + '/famille-sombre.png' });

  // --- Agenda : un calendrier Apple public (faux iCloud servi par le test), vu par la famille et par lui
  const jourIcs = (dans) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(Date.now() + dans * 86400000)).replace(/-/g, '');
  const ics = ['BEGIN:VCALENDAR',
    'BEGIN:VEVENT', 'UID:k', 'DTSTART;TZID=Europe/Paris:' + jourIcs(0) + 'T235500', 'DURATION:PT4M', 'SUMMARY:Kiné', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:a', 'DTSTART;VALUE=DATE:' + jourIcs(1), 'SUMMARY:Anniversaire de Marie', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:d', 'DTSTART;TZID=Europe/Paris:' + jourIcs(3) + 'T143000', 'DURATION:PT30M', 'SUMMARY:Docteur Martin', 'LOCATION:Cabinet médical', 'END:VEVENT',
    'END:VCALENDAR'].join('\r\n');
  await ctx.route('https://p01-caldav.icloud.com/**', r => r.fulfill({ status: 200, body: ics, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'text/calendar' } }));
  await fam.click('[data-onglet="agenda"]');
  verifier(await fam.isVisible('.resume.non-relie'), 'famille : « pas encore relié » tant que le lien manque');
  // Le lien se colle depuis ses réglages (appui de 2 secondes), plus depuis l'écran famille.
  await lui.click('[data-onglet="accueil"]').catch(() => {});
  const reglage = await (await lui.$('#b-reglages')).boundingBox();
  await lui.mouse.move(reglage.x + 20, reglage.y + 20); await lui.mouse.down(); await attendre(2300); await lui.mouse.up();
  await lui.waitForSelector('[data-source="apple"]');
  verifier(true, 'lui : réglages ouverts par appui long');
  await attendre(800);
  await lui.click('[data-source="apple"]');
  await lui.fill('#lien-agenda-lui', 'webcal://p01-caldav.icloud.com/published/2/essai');
  await attendre(800);
  await lui.click('[data-action="enregistrer-agenda"]');
  await lui.waitForSelector('.relie');
  await fam.reload();
  await fam.waitForSelector('.jour-famille');
  const texteFam = await fam.textContent('#ecran');
  verifier(texteFam.includes('Kiné') && texteFam.includes('Docteur Martin') && texteFam.includes('Cabinet médical'), 'famille : agenda des 8 jours affiché');
  await fam.screenshot({ path: sortie + '/famille-agenda.png', fullPage: true });
  await lui.reload();
  await lui.waitForSelector('.agenda-lui');
  const texteLui = await lui.textContent('.agenda-lui');
  verifier(texteLui.includes('Today') && texteLui.includes('Kiné') && texteLui.includes('Tomorrow') && texteLui.includes('Anniversaire'), 'lui : aujourd\'hui et demain affichés');
  verifier(!texteLui.includes('Docteur'), 'lui : pas les jours suivants');
  await lui.screenshot({ path: sortie + '/lui-agenda.png' });

  // --- Famille : QR codes d'invitation (lui / famille). Serveur fictif : les liens sont cachés en mode essai.
  const faux = 'https://exemple.invalid/macros/s/AKfycbz0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTU/exec';
  const inv = await ctx.newPage();
  inv.on('pageerror', e => erreurs.push('qr : ' + e.message));
  await inv.setViewportSize({ width: 390, height: 844 });
  await inv.goto('http://localhost:8765/famille.html?s=' + encodeURIComponent(faux) + '&k=cle-test-42');
  await inv.waitForSelector('[data-onglet="plus"]');
  await inv.click('[data-onglet="plus"]');
  let jsqr = null;
  try { jsqr = require.resolve(process.env.JSQR || 'jsqr'); } catch (e) { console.log('  (jsqr absent : contenu des QR codes non vérifié)'); }
  if (jsqr) await inv.addScriptTag({ path: jsqr });
  for (const page of ['index.html', 'famille.html']) {
    await inv.click(`[data-qr="${page}"]`);
    await inv.waitForSelector('.boite-modale svg.qr');
    await attendre(600); // fin de l'animation d'ouverture
    await inv.screenshot({ path: sortie + '/famille-qr-' + page.replace('.html', '') + '.png' });
    if (jsqr) {
      const lu = await inv.evaluate(async () => {
        const svg = document.querySelector('.boite-modale svg.qr');
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await img.decode();
        const c = document.createElement('canvas');
        c.width = c.height = 600;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, 600, 600);
        const r = jsQR(g.getImageData(0, 0, 600, 600).data, 600, 600);
        return r && r.data;
      });
      const attendu = 'http://localhost:8765/' + page + '?s=' + encodeURIComponent(faux) + '&k=cle-test-42';
      verifier(lu === attendu, 'famille : le QR code ' + page + ' contient le bon lien');
    }
    // Affiche A4 ouverte depuis la fenêtre : même lien dans son QR code
    const [aff] = await Promise.all([ctx.waitForEvent('page'), inv.click('.lien-affiche')]);
    aff.on('pageerror', e => erreurs.push('affiche : ' + e.message));
    await aff.waitForSelector('.feuille svg.qr');
    await attendre(300);
    await aff.screenshot({ path: sortie + '/affiche-' + page.replace('.html', '') + '.png', fullPage: true });
    if (jsqr) {
      await aff.addScriptTag({ path: jsqr });
      const lu = await aff.evaluate(async () => {
        const svg = document.querySelector('.feuille svg.qr');
        const img = new Image();
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await img.decode();
        const c = document.createElement('canvas');
        c.width = c.height = 600;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, 600, 600);
        const r = jsQR(g.getImageData(0, 0, 600, 600).data, 600, 600);
        return r && r.data;
      });
      verifier(lu === 'http://localhost:8765/' + page + '?s=' + encodeURIComponent(faux) + '&k=cle-test-42', 'affiche A4 ' + page + ' : bon lien dans le QR code');
    }
    await aff.close();
    await inv.click('[data-fermer]');
  }

  verifier(erreurs.length === 0, 'aucune erreur JavaScript' + (erreurs.length ? ' : ' + erreurs.join(' | ') : ''));
  await nav.close();
  serveur.close();
})().catch(async e => { console.error(e.message); process.exit(1); });
