// Écran affiché quand l'appareil n'a pas encore l'adresse du serveur (premier lancement sans lien).
function ecranInstallation(conteneur, surValidation) {
  const t = App.t, e = App.echapper;
  conteneur.innerHTML = `
    <section class="carte installation">
      <h1>${e(t('installation'))}</h1>
      <p>${e(t('installAide'))}</p>
      <label>${e(t('adresseServeur'))}<input id="inst-s" type="url" autocomplete="off" spellcheck="false"></label>
      <label>${e(t('cle'))}<input id="inst-k" type="text" autocomplete="off" spellcheck="false"></label>
      <button class="bouton principal" id="inst-ok">${e(t('valider'))}</button>
      <button class="bouton" id="inst-demo">${e(t('essayer'))}</button>
    </section>`;
  conteneur.querySelector('#inst-ok').onclick = () => {
    const s = conteneur.querySelector('#inst-s').value.trim();
    const k = conteneur.querySelector('#inst-k').value.trim();
    if (!/^https:\/\//.test(s)) return;
    const cfg = { s, k };
    App.enregistrerConfig(cfg);
    surValidation(cfg);
  };
  conteneur.querySelector('#inst-demo').onclick = () => {
    const cfg = { s: 'demo', k: '' };
    App.enregistrerConfig(cfg);
    surValidation(cfg);
  };
}
