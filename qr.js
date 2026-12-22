// Dessine un QR code en SVG (utilise qrcode.js, chargé avant). Sert à l'écran famille et aux affiches A4.
// Toujours noir sur blanc, même en mode sombre : les appareils photo lisent mal un code inversé.
function svgQr(texte) {
  const qr = qrcode(0, 'M');
  qr.addData(texte);
  qr.make();
  const n = qr.getModuleCount(), marge = 4;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + marge} ${r + marge}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 2 * marge} ${n + 2 * marge}" shape-rendering="crispEdges" role="img" aria-label="QR code">
      <rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
