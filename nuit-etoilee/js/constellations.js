/* Nuit Étoilée — page des constellations */
(function () {
  'use strict';
  var K = window.Catalogue, NE = window.NE;
  var RAD = Math.PI / 180;

  function vecteur(ra, dec) {
    var a = ra * 15 * RAD, d = dec * RAD;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  }

  // Dessine une constellation en SVG (projection gnomonique centrée sur ses étoiles)
  function svgConstellation(c, grand) {
    var ids = [];
    c.lignes.forEach(function (l) { l.forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); }); });
    var vs = ids.map(function (id) { var s = K.etoiles[id]; return vecteur(s[0], s[1]); });
    var m = [0, 0, 0];
    vs.forEach(function (v) { m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; });
    var n = Math.hypot(m[0], m[1], m[2]); m = m.map(function (x) { return x / n; });
    // base locale : est (vers RA croissante) et nord
    var est = [-m[1], m[0], 0]; var ne = Math.hypot(est[0], est[1]);
    if (ne < 1e-6) est = [0, 1, 0]; else est = est.map(function (x) { return x / ne; });
    var nord = [m[1] * est[2] - m[2] * est[1], m[2] * est[0] - m[0] * est[2], m[0] * est[1] - m[1] * est[0]];
    var pts = vs.map(function (v) {
      var dot = v[0] * m[0] + v[1] * m[1] + v[2] * m[2];
      var x = (v[0] * est[0] + v[1] * est[1] + v[2] * est[2]) / dot;
      var y = (v[0] * nord[0] + v[1] * nord[1] + v[2] * nord[2]) / dot;
      return [-x, -y]; // est à gauche, nord en haut (comme dans le ciel)
    });
    var minX = Math.min.apply(null, pts.map(function (p) { return p[0]; })), maxX = Math.max.apply(null, pts.map(function (p) { return p[0]; }));
    var minY = Math.min.apply(null, pts.map(function (p) { return p[1]; })), maxY = Math.max.apply(null, pts.map(function (p) { return p[1]; }));
    var W = 400, H = 300, marge = grand ? 50 : 36;
    var ech = Math.min((W - 2 * marge) / (maxX - minX || 1), (H - 2 * marge) / (maxY - minY || 1));
    var ox = (W - (maxX - minX) * ech) / 2, oy = (H - (maxY - minY) * ech) / 2;
    var P = {};
    ids.forEach(function (id, i) { P[id] = [ox + (pts[i][0] - minX) * ech, oy + (pts[i][1] - minY) * ech]; });

    var svg = '<svg viewBox="0 0 400 300" role="img" aria-label="Dessin de la constellation ' + c.nom + '">';
    // petites étoiles de fond (décoratives, toujours les mêmes pour une constellation)
    var graine = 0; for (var k = 0; k < c.id.length; k++) graine = (graine * 31 + c.id.charCodeAt(k)) >>> 0;
    function alea() { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; }
    for (var j = 0; j < 40; j++) svg += '<circle cx="' + (alea() * 400).toFixed(1) + '" cy="' + (alea() * 300).toFixed(1) + '" r="' + (alea() * 0.8 + 0.3).toFixed(2) + '" fill="#fff" opacity="' + (alea() * 0.35 + 0.1).toFixed(2) + '"/>';
    c.lignes.forEach(function (l, i) {
      var a = P[l[0]], b = P[l[1]];
      svg += '<line class="ligne' + (grand ? ' ligne-anim' : '') + '" style="animation-delay:' + (i * 0.12) + 's" x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>';
    });
    var boites = [];
    ids.slice().sort(function (a, b) { return K.etoiles[a][2] - K.etoiles[b][2]; }).forEach(function (id) {
      var s = K.etoiles[id], p = P[id];
      var r = Math.max(1.6, 5.2 - s[2] * 0.95);
      if (s[2] < 1.6) svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (r * 3) + '" fill="url(#halo)"/>';
      svg += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + r.toFixed(2) + '" fill="#fff"/>';
      if (grand && s[3]) {
        var bx = p[0] + r + 4, by = p[1] - r, bw = s[3].length * 6.2;
        if (bx + bw > 398) bx = p[0] - r - 4 - bw;
        var gene = boites.some(function (o) { return bx < o[0] + o[2] && o[0] < bx + bw && by - 10 < o[1] && o[1] - 10 < by; });
        if (!gene) { boites.push([bx, by, bw]); svg += '<text x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '">' + s[3] + '</text>'; }
      }
    });
    svg += '<defs><radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs></svg>';
    return svg;
  }

  var liste = document.getElementById('liste');
  var cartes = [];
  K.constellations.forEach(function (c) {
    var b = document.createElement('button');
    b.className = 'carte carte-lien const-carte apparait visible';
    b.setAttribute('aria-label', 'Ouvrir la fiche : ' + c.nom);
    b.innerHTML = svgConstellation(c, false) +
      '<h3>' + c.nom + '</h3><div class="latin">' + c.latin + '</div>' +
      '<div class="puces"><span class="puce">' + c.saison + '</span><span class="puce">' + c.hemi + '</span></div>';
    b.addEventListener('click', function () { ouvrir(c); });
    liste.appendChild(b);
    var etoilesNoms = [];
    c.lignes.forEach(function (l) { l.forEach(function (id) { if (K.etoiles[id][3]) etoilesNoms.push(K.etoiles[id][3]); }); });
    cartes.push({ el: b, c: c, texte: sansAccents([c.nom, c.latin, c.mythe, c.faits.join(' '), etoilesNoms.join(' ')].join(' ')) });
  });

  function sansAccents(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  /* ---------- Filtres ---------- */
  var filtre = '', cherche = document.getElementById('cherche');
  document.querySelectorAll('#filtres button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#filtres button').forEach(function (x) { x.classList.remove('actif'); });
      b.classList.add('actif'); filtre = b.getAttribute('data-f'); appliquer();
    });
  });
  cherche.addEventListener('input', appliquer);
  function appliquer() {
    var q = sansAccents(cherche.value.trim()), n = 0;
    cartes.forEach(function (x) {
      var ok = true;
      if (filtre === 'Sud') ok = x.c.hemi === 'Sud';
      else if (filtre) ok = x.c.saison.indexOf(filtre) === 0;
      if (q) ok = ok && x.texte.indexOf(q) >= 0;
      x.el.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    document.getElementById('vide').style.display = n ? 'none' : 'block';
  }

  /* ---------- Fiche détaillée ---------- */
  var voile = document.getElementById('voile'), modale = document.getElementById('modale'), dernierFocus = null;
  function ouvrir(c, sansHistorique) {
    dernierFocus = document.activeElement;
    var i = K.constellations.indexOf(c);
    var prec = K.constellations[(i - 1 + K.constellations.length) % K.constellations.length];
    var suiv = K.constellations[(i + 1) % K.constellations.length];
    modale.innerHTML = '<button class="fermer" aria-label="Fermer">✕</button>' +
      svgConstellation(c, true) +
      '<h2 id="m-titre">' + c.nom + '</h2>' +
      '<div class="latin legende" style="font-style:italic">' + c.latin + ' · ' + c.saison + ' · hémisphère : ' + c.hemi.toLowerCase() + '</div>' +
      '<h3 style="margin-top:18px">📜 La légende</h3><p></p>' +
      '<h3>✨ Le savais-tu ?</h3><ul class="liste-faits"></ul>' +
      '<div class="astuce"><strong>Pour la trouver :</strong> <span></span></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px">' +
      '<a class="bouton bouton-or" href="carte.html#' + c.id + '">🔭 Voir dans le ciel</a>' +
      '<button class="bouton bouton-fantome" data-nav="prec">← ' + prec.nom + '</button>' +
      '<button class="bouton bouton-fantome" data-nav="suiv">' + suiv.nom + ' →</button></div>';
    modale.querySelector('p').textContent = c.mythe;
    modale.querySelector('.astuce span').textContent = c.astuce;
    var ul = modale.querySelector('ul');
    c.faits.forEach(function (f) { var li = document.createElement('li'); li.textContent = f; ul.appendChild(li); });
    modale.querySelector('.fermer').addEventListener('click', fermer);
    modale.querySelector('[data-nav="prec"]').addEventListener('click', function () { ouvrir(prec); });
    modale.querySelector('[data-nav="suiv"]').addEventListener('click', function () { ouvrir(suiv); });
    voile.classList.add('ouvert');
    document.body.style.overflow = 'hidden';
    modale.scrollTop = 0;
    modale.querySelector('.fermer').focus();
    if (!sansHistorique) history.replaceState(null, '', '#' + c.id);
  }
  function fermer() {
    voile.classList.remove('ouvert');
    document.body.style.overflow = '';
    history.replaceState(null, '', location.pathname);
    if (dernierFocus) dernierFocus.focus();
  }
  voile.addEventListener('click', function (e) { if (e.target === voile) fermer(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && voile.classList.contains('ouvert')) fermer(); });

  var ancre = location.hash.slice(1);
  if (ancre) {
    var c = K.constellations.filter(function (x) { return x.id === ancre; })[0];
    if (c) ouvrir(c, true);
  }
})();
