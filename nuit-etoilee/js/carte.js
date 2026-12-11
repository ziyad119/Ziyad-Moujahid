/* =========================================================
   Nuit Étoilée — carte du ciel interactive
   Projection stéréographique centrée sur le zénith.
   ========================================================= */
(function () {
  'use strict';
  var A = window.Astro, K = window.Catalogue, NE = window.NE;
  var RAD = Math.PI / 180;

  var cv = document.getElementById('ciel');
  var ctx = cv.getContext('2d');

  var PLANETES = [
    { id: 'mercure', nom: 'Mercure', couleur: '#c9b9a6', desc: "La plus petite planète et la plus proche du Soleil. Difficile à voir : elle reste toujours basse, juste après le coucher ou avant le lever du Soleil." },
    { id: 'venus', nom: 'Vénus', couleur: '#fff3cf', desc: "L'« étoile du Berger ». Après la Lune, c'est l'objet le plus brillant de la nuit. Elle est couverte de nuages acides et sa surface dépasse 460 °C." },
    { id: 'mars', nom: 'Mars', couleur: '#ff8a5c', desc: "La planète rouge, couverte de poussière d'oxyde de fer (de la rouille !). Elle possède le plus grand volcan du système solaire, Olympus Mons." },
    { id: 'jupiter', nom: 'Jupiter', couleur: '#f3d9b1', desc: "La géante du système solaire. Avec de simples jumelles bien tenues, on peut voir ses quatre grandes lunes, découvertes par Galilée en 1610." },
    { id: 'saturne', nom: 'Saturne', couleur: '#ead49b', desc: "La planète aux anneaux. Il faut un petit télescope pour les voir, mais à l'œil nu elle brille d'une lumière jaune et calme." },
    { id: 'uranus', nom: 'Uranus', couleur: '#a8e6f0', desc: "Une géante de glace couchée sur le côté. Tout juste visible à l'œil nu dans un ciel parfaitement noir." },
    { id: 'neptune', nom: 'Neptune', couleur: '#6f8cff', desc: "La planète la plus lointaine, découverte en 1846 grâce aux calculs d'Urbain Le Verrier avant même d'être vue. Invisible à l'œil nu." }
  ];

  var COULEURS = {
    betelgeuse: '#ffb27a', antares: '#ff9a7a', aldebaran: '#ffc48a', arcturus: '#ffcf96', pollux: '#ffd9a8',
    mirach: '#ffcf9e', alphard: '#ffc59a', kochab: '#ffd2a0', dubhe: '#ffe0b0', schedar: '#ffd9a8', mira: '#ff9e80',
    capella: '#fff1c6', rigel: '#cfe0ff', spica: '#c4d8ff', vega: '#dde8ff', sirius: '#e3edff', regulus: '#d6e4ff',
    achernar: '#c6d8ff', deneb: '#f0f4ff', altair: '#f5f7ff', bellatrix: '#cdddff', acrux: '#c8dbff'
  };

  // Étoile -> constellation
  var constellationDe = {};
  K.constellations.forEach(function (c) {
    c.lignes.forEach(function (l) { l.forEach(function (id) { if (!constellationDe[id]) constellationDe[id] = c; }); });
  });

  /* ---------- État ---------- */
  var etat = {
    base: new Date(), decalage: 0, orient: 180,
    zoom: 1, panX: 0, panY: 0,
    lecture: false, selection: null,
    lieu: NE.lieuEnregistre()
  };
  var opts = {
    lignes: document.getElementById('opt-lignes'),
    noms: document.getElementById('opt-noms'),
    etoilesNoms: document.getElementById('opt-etoiles-noms'),
    voie: document.getElementById('opt-voie'),
    grille: document.getElementById('opt-grille'),
    nuit: document.getElementById('opt-nuit')
  };
  var cibles = []; // objets cliquables dessinés
  var W = 0, cx = 0, cy = 0, R = 0;

  function dateCourante() { return new Date(etat.base.getTime() + etat.decalage * 60000); }

  /* ---------- Projection ---------- */
  function projeter(alt, az) {
    var r = R * Math.tan((90 - alt) * RAD / 2); // horizon -> R
    var a = (az - etat.orient) * RAD;
    var x = cx + r * Math.sin(a), y = cy + r * Math.cos(a);
    return { x: cx + (x - cx) * etat.zoom + etat.panX, y: cy + (y - cy) * etat.zoom + etat.panY };
  }

  function horizontal(ra, dec, jd) { return A.eqToHor(ra, dec, etat.lieu.lat, etat.lieu.lon, jd); }

  function couleurCiel(altSoleil) {
    if (altSoleil > 0) return ['#3b6fb6', '#8fb8e8'];
    if (altSoleil > -6) return ['#1d2f63', '#c77a5c'];
    if (altSoleil > -12) return ['#0f1739', '#2f3a6b'];
    if (altSoleil > -18) return ['#080c22', '#161d3d'];
    return ['#04050f', '#0b1028'];
  }

  /* ---------- Dessin ---------- */
  function dessiner() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = cv.clientWidth;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W / 2; cy = W / 2; R = W / 2 - (W < 500 ? 22 : 30);
    cibles = [];

    var d = dateCourante(), jd = A.julianDate(d);
    var sol = A.sun(jd), solH = horizontal(sol.ra, sol.dec, jd);
    var Rz = R * etat.zoom, centre = { x: cx + etat.panX, y: cy + etat.panY };

    ctx.clearRect(0, 0, W, W);

    // Fond du ciel
    var cc = couleurCiel(solH.alt);
    var grad = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, Rz);
    grad.addColorStop(0, cc[0]); grad.addColorStop(1, cc[1]);
    ctx.save();
    ctx.beginPath(); ctx.arc(centre.x, centre.y, Rz, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.clip();

    var nuitNoire = solH.alt < -12;
    var visibiliteEtoiles = solH.alt > 0 ? 0.08 : solH.alt > -6 ? 0.35 : solH.alt > -12 ? 0.75 : 1;

    // Voie lactée
    if (opts.voie.checked && nuitNoire) {
      var pts = K.voieLactee.map(function (p) { var h = horizontal(p[0], p[1], jd); return h.alt > -25 ? projeter(h.alt, h.az) : null; });
      [[0.2, 'rgba(160,170,255,0.05)'], [0.11, 'rgba(185,195,255,0.06)'], [0.05, 'rgba(220,225,255,0.07)']].forEach(function (c) {
        ctx.strokeStyle = c[1]; ctx.lineWidth = Rz * c[0]; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        var enCours = false;
        pts.forEach(function (p) {
          if (!p) { enCours = false; return; }
          if (!enCours) { ctx.moveTo(p.x, p.y); enCours = true; } else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      });
    }

    // Grille
    if (opts.grille.checked) {
      ctx.strokeStyle = 'rgba(150,170,255,0.18)'; ctx.lineWidth = 1;
      [30, 60].forEach(function (alt) {
        var r = R * Math.tan((90 - alt) * RAD / 2) * etat.zoom;
        ctx.beginPath(); ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2); ctx.stroke();
      });
      for (var az = 0; az < 360; az += 45) {
        var p = projeter(0, az);
        ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
    }

    // Positions des étoiles
    var pos = {};
    Object.keys(K.etoiles).forEach(function (id) {
      var s = K.etoiles[id], h = horizontal(s[0], s[1], jd);
      pos[id] = { h: h, p: projeter(h.alt, h.az) };
    });

    // Lignes des constellations
    if (opts.lignes.checked) {
      ctx.lineWidth = 1.2;
      K.constellations.forEach(function (c) {
        var sel = etat.selection && etat.selection.type === 'constellation' && etat.selection.c === c;
        ctx.strokeStyle = sel ? 'rgba(245,201,106,0.9)' : 'rgba(140,160,255,' + (0.45 * visibiliteEtoiles + 0.1) + ')';
        ctx.lineWidth = sel ? 2.2 : 1.2;
        ctx.beginPath();
        c.lignes.forEach(function (l) {
          var a = pos[l[0]], b = pos[l[1]];
          if (a.h.alt < -15 || b.h.alt < -15) return;
          ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
        });
        ctx.stroke();
      });
    }

    // Étoiles
    var echelle = Math.max(0.8, Math.min(1.6, W / 600)) * Math.sqrt(etat.zoom);
    Object.keys(K.etoiles).forEach(function (id) {
      var s = K.etoiles[id], P = pos[id];
      if (P.h.alt < -1) return;
      var mag = s[2];
      var lim = 4.6 - (1 - visibiliteEtoiles) * 4.5;
      if (mag > lim) return;
      var r = Math.max(0.7, (3.4 - mag * 0.62)) * echelle;
      // extinction près de l'horizon
      var ext = P.h.alt < 10 ? 0.45 + P.h.alt / 18 : 1;
      var coul = COULEURS[id] || '#ffffff';
      if (mag < 1.5) {
        var gl = ctx.createRadialGradient(P.p.x, P.p.y, 0, P.p.x, P.p.y, r * 4);
        gl.addColorStop(0, hexA(coul, 0.35 * ext)); gl.addColorStop(1, hexA(coul, 0));
        ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(P.p.x, P.p.y, r * 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = Math.max(0.2, Math.min(1, ext * visibiliteEtoiles + 0.15));
      ctx.fillStyle = coul;
      ctx.beginPath(); ctx.arc(P.p.x, P.p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      if (s[3]) cibles.push({ x: P.p.x, y: P.p.y, r: r + 6, type: 'etoile', id: id, prio: 2 - mag * 0.1 });
      var estSel = etat.selection && etat.selection.type === 'etoile' && etat.selection.id === id;
      if (s[3] && (estSel || (opts.etoilesNoms.checked && (mag < 1.7 || etat.zoom > 2.2)))) {
        etiquette(s[3], P.p.x + r + 4, P.p.y - r - 2, estSel ? '#f5c96a' : 'rgba(220,225,255,0.85)', 12, 'left', false, estSel ? 100 : 20 - mag);
      }
    });

    // Noms des constellations
    if (opts.noms.checked && (solH.alt < -4 || (etat.selection && etat.selection.type === 'constellation'))) {
      K.constellations.forEach(function (c) {
        var ids = {}, sx = 0, sy = 0, n = 0, haut = 0;
        c.lignes.forEach(function (l) { ids[l[0]] = 1; ids[l[1]] = 1; });
        Object.keys(ids).forEach(function (id) {
          var P = pos[id]; n++;
          if (P.h.alt > 0) { haut++; }
          sx += P.p.x; sy += P.p.y;
        });
        if (haut / n < 0.5) return;
        var x = sx / n, y = sy / n;
        var sel = etat.selection && etat.selection.type === 'constellation' && etat.selection.c === c;
        if (solH.alt >= -4 && !sel) return;
        etiquette(c.nom.toUpperCase(), x, y + 18, sel ? '#f5c96a' : 'rgba(155,170,255,0.75)', W < 500 ? 9 : 11, 'center', true, sel ? 100 : 10);
        cibles.push({ x: x, y: y + 14, r: 30, type: 'constellation', c: c, prio: 0 });
      });
    }

    // Planètes
    PLANETES.forEach(function (pl) {
      var p = A.planet(pl.id, jd), h = horizontal(p.ra, p.dec, jd);
      if (h.alt < -1) return;
      var mag = A.planetMagnitude(pl.id, jd);
      var P = projeter(h.alt, h.az);
      var r = Math.max(2, 4.2 - mag * 0.45) * echelle;
      var gl = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, r * 3.5);
      gl.addColorStop(0, hexA(pl.couleur, 0.45)); gl.addColorStop(1, hexA(pl.couleur, 0));
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(P.x, P.y, r * 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pl.couleur; ctx.beginPath(); ctx.arc(P.x, P.y, r, 0, Math.PI * 2); ctx.fill();
      if (pl.id === 'saturne') {
        ctx.strokeStyle = hexA(pl.couleur, 0.8); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(P.x, P.y, r * 2, r * 0.7, -0.4, 0, Math.PI * 2); ctx.stroke();
      }
      etiquette(pl.nom, P.x + r + 5, P.y + 4, '#ffe6a8', 13, 'left', false, 40 - mag);
      cibles.push({ x: P.x, y: P.y, r: r + 12, type: 'planete', pl: pl, prio: 5 });
    });

    // Lune
    var lu = A.moon(jd), luH = horizontal(lu.ra, lu.dec, jd);
    if (luH.alt > -1) {
      var P = projeter(luH.alt, luH.az);
      var taille = Math.max(22, 26 * echelle);
      var ph = A.moonPhase(d);
      var tmp = luneImage(ph.elongation, taille);
      // orienter le côté éclairé vers le Soleil
      var sP = projeter(solH.alt, solH.az);
      var angle = Math.atan2(sP.y - P.y, sP.x - P.x);
      ctx.save(); ctx.translate(P.x, P.y);
      var croiss = ph.elongation < 180;
      ctx.rotate(angle - (croiss ? 0 : Math.PI));
      ctx.drawImage(tmp, -taille / 2, -taille / 2, taille, taille);
      ctx.restore();
      etiquette('Lune', P.x + taille / 2 + 4, P.y + 4, '#fff6dd', 13, 'left', false, 60);
      cibles.push({ x: P.x, y: P.y, r: taille / 2 + 8, type: 'lune', prio: 6 });
    }

    // Soleil
    if (solH.alt > -1) {
      var S = projeter(solH.alt, solH.az);
      var g2 = ctx.createRadialGradient(S.x, S.y, 0, S.x, S.y, 40);
      g2.addColorStop(0, 'rgba(255,240,180,1)'); g2.addColorStop(0.25, 'rgba(255,210,120,0.8)'); g2.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(S.x, S.y, 40, 0, Math.PI * 2); ctx.fill();
      etiquette('Soleil', S.x + 16, S.y + 4, '#fff1c0', 13, 'left', false, 70);
      cibles.push({ x: S.x, y: S.y, r: 22, type: 'soleil', prio: 7 });
    }

    ctx.restore();
    viderEtiquettes();

    // Horizon et points cardinaux
    ctx.strokeStyle = 'rgba(245,201,106,0.55)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(centre.x, centre.y, Rz, 0, Math.PI * 2); ctx.stroke();
    var CARD = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SO'], [270, 'O'], [315, 'NO']];
    CARD.forEach(function (c) {
      var a = (c[0] - etat.orient) * RAD;
      var off = W < 500 ? 11 : 16;
      var x = centre.x + (Rz + off) * Math.sin(a), y = centre.y + (Rz + off) * Math.cos(a);
      if (x < 4 || x > W - 4 || y < 4 || y > W - 4) return;
      ctx.font = (c[1].length === 1 ? '700 15px ' : '600 11px ') + 'system-ui, sans-serif';
      ctx.fillStyle = c[1] === 'N' ? '#ff8f7a' : c[1].length === 1 ? '#f5c96a' : 'rgba(200,205,235,0.7)';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c[1], x, y);
    });
    ctx.textBaseline = 'alphabetic';

    // Informations
    var etatTxt = solH.alt > 0 ? '☀️ Il fait jour' : solH.alt > -6 ? '🌆 Crépuscule' : solH.alt > -12 ? '🌌 Crépuscule nautique' : solH.alt > -18 ? '🌃 Presque nuit noire' : '🌌 Nuit noire';
    document.getElementById('etat-ciel').textContent = etatTxt + ' · ' + etat.lieu.nom;
    document.getElementById('voir-nuit').hidden = solH.alt < -12;
    var ecartTZ = Math.abs(-d.getTimezoneOffset() / 60 - etat.lieu.lon / 15);
    document.getElementById('note-heure').hidden = ecartTZ < 2.5;
    document.getElementById('heure-affichee').textContent = NE.heure(d);
    document.getElementById('date-affichee').textContent = NE.dateLongue(d) + (etat.decalage ? ' (' + (etat.decalage > 0 ? '+' : '') + formatDuree(etat.decalage) + ')' : '');

    majListe(jd, pos);
    if (etat.selection) majDetails(etat.selection, d);
  }

  function formatDuree(min) {
    var a = Math.abs(min), h = Math.floor(a / 60), m = a % 60;
    return (min < 0 ? '−' : '') + (h ? h + ' h ' : '') + (m ? m + ' min' : '');
  }

  var fileEtiq = [];
  function etiquette(txt, x, y, coul, taille, align, espace, prio) {
    fileEtiq.push({ txt: txt, x: x, y: y, coul: coul, taille: taille, align: align, espace: espace, prio: prio || 0 });
  }
  function viderEtiquettes() {
    var boites = [];
    fileEtiq.sort(function (a, b) { return b.prio - a.prio; });
    fileEtiq.forEach(function (e) {
      ctx.font = (e.espace ? '600 ' : '500 ') + e.taille + 'px system-ui, sans-serif';
      var w = ctx.measureText(e.txt).width + (e.espace ? e.txt.length * 2 : 0);
      var x0 = e.align === 'center' ? e.x - w / 2 : e.x;
      // ne pas sortir du cadre
      if (x0 + w > W - 4) { x0 = W - 4 - w; e.x = e.align === 'center' ? x0 + w / 2 : x0; }
      if (x0 < 4) { x0 = 4; e.x = e.align === 'center' ? x0 + w / 2 : x0; }
      var b = { x: x0 - 2, y: e.y - e.taille, w: w + 4, h: e.taille + 4 };
      var gene = boites.some(function (o) { return b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && o.y < b.y + b.h; });
      if (gene && e.prio < 50) return;
      boites.push(b);
      dessinerEtiquette(e.txt, e.x, e.y, e.coul, e.taille, e.align, e.espace);
    });
    fileEtiq = [];
  }
  function dessinerEtiquette(txt, x, y, coul, taille, align, espace) {
    ctx.font = (espace ? '600 ' : '500 ') + taille + 'px system-ui, sans-serif';
    ctx.textAlign = align;
    if (espace && ctx.letterSpacing !== undefined) ctx.letterSpacing = '2px';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(5,6,15,0.7)';
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = coul; ctx.fillText(txt, x, y);
    if (espace && ctx.letterSpacing !== undefined) ctx.letterSpacing = '0px';
  }

  function hexA(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  var cacheLune = { cle: '', c: null };
  function luneImage(elong, taille) {
    var cle = Math.round(elong) + '-' + Math.round(taille);
    if (cacheLune.cle === cle) return cacheLune.c;
    var c = document.createElement('canvas');
    c.style.width = taille + 'px';
    // dessinée « éclairée à droite » ; la rotation l'oriente vers le Soleil
    NE.dessinerLune(c, elong < 180 ? elong : elong, { taille: taille, marge: 1, halo: false });
    cacheLune = { cle: cle, c: c };
    return c;
  }

  /* ---------- Liste des astres visibles ---------- */
  var dernierListe = '';
  function majListe(jd, pos) {
    var items = [];
    var lu = A.moon(jd), luH = horizontal(lu.ra, lu.dec, jd);
    if (luH.alt > 0) items.push({ nom: '🌙 Lune', h: luH, sel: { type: 'lune' }, mag: -12 });
    PLANETES.forEach(function (pl) {
      var p = A.planet(pl.id, jd), h = horizontal(p.ra, p.dec, jd);
      var mag = A.planetMagnitude(pl.id, jd);
      if (h.alt > 0 && mag < 6) items.push({ nom: '🪐 ' + pl.nom, h: h, sel: { type: 'planete', pl: pl }, mag: mag });
    });
    Object.keys(K.etoiles).forEach(function (id) {
      var s = K.etoiles[id];
      if (s[3] && s[2] < 1.6 && pos[id].h.alt > 0) items.push({ nom: '✦ ' + s[3], h: pos[id].h, sel: { type: 'etoile', id: id }, mag: s[2] });
    });
    items.sort(function (a, b) { return a.mag - b.mag; });
    var cle = items.map(function (i) { return i.nom + Math.round(i.h.alt / 5) + Math.round(i.h.az / 22.5); }).join('|');
    if (cle === dernierListe) return;
    dernierListe = cle;
    var ul = document.getElementById('liste-visible');
    ul.innerHTML = '';
    if (!items.length) { ul.innerHTML = '<li class="legende">Rien de brillant au-dessus de l\'horizon.</li>'; return; }
    items.forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.innerHTML = '<span></span><small></small>';
      b.firstChild.textContent = it.nom;
      b.lastChild.textContent = direction(it.h.az) + ' · ' + Math.round(it.h.alt) + '° de haut';
      b.addEventListener('click', function () { selectionner(it.sel); window.scrollTo({ top: cv.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' }); });
      li.appendChild(b); ul.appendChild(li);
    });
  }

  var DIRS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  function direction(az) { return DIRS[Math.round(az / 45) % 8]; }
  function hauteurTexte(alt) {
    if (alt < 0) return 'sous l\'horizon';
    if (alt < 15) return 'bas sur l\'horizon';
    if (alt < 45) return 'à mi-hauteur';
    if (alt < 75) return 'haut dans le ciel';
    return 'presque au-dessus de ta tête';
  }

  /* ---------- Détails de la sélection ---------- */
  function selectionner(sel) {
    etat.selection = sel;
    dessiner();
  }

  function minuitDe(d) { var m = new Date(d); m.setHours(0, 0, 0, 0); return m; }

  function majDetails(sel, d) {
    var jd = A.julianDate(d), box = document.getElementById('details');
    var lignes = [], titre = '', type = '', texte = '', lien = '';
    var lat = etat.lieu.lat, lon = etat.lieu.lon;
    function riseSetTxt(fn) {
      var rs = A.riseSet(fn, lat, lon, minuitDe(d), 0);
      if (!rs.rise && !rs.set) {
        var h = fn(jd); var alt = A.eqToHor(h.ra, h.dec, lat, lon, jd).alt;
        return [['Lever / coucher', alt > 0 ? 'ne se couche jamais ici' : 'ne se lève pas ici']];
      }
      return [['Lever', NE.heure(rs.rise)], ['Coucher', NE.heure(rs.set)]];
    }
    if (sel.type === 'etoile') {
      var s = K.etoiles[sel.id], h = horizontal(s[0], s[1], jd), c = constellationDe[sel.id];
      titre = s[3]; type = 'Étoile' + (c ? ' · ' + c.nom : '');
      lignes.push(['Position', direction(h.az) + ', ' + hauteurTexte(h.alt)]);
      lignes.push(['Hauteur', Math.round(h.alt) + '°']);
      lignes.push(['Magnitude', s[2].toFixed(2).replace('.', ',') + (s[2] < 0.5 ? ' (très brillante)' : '')]);
      lignes = lignes.concat(riseSetTxt(function () { return { ra: s[0], dec: s[1] }; }));
      if (c) { texte = c.astuce; lien = 'constellations.html#' + c.id; }
    } else if (sel.type === 'planete') {
      var pl = sel.pl, p = A.planet(pl.id, jd), hp = horizontal(p.ra, p.dec, jd);
      titre = pl.nom; type = 'Planète';
      texte = pl.desc;
      lignes.push(['Position', direction(hp.az) + ', ' + hauteurTexte(hp.alt)]);
      lignes.push(['Hauteur', Math.round(hp.alt) + '°']);
      lignes.push(['Distance', Math.round(p.dist * 149.6) + ' millions de km']);
      var minLum = p.dist * 149597870.7 / 299792.458 / 60;
      lignes.push(['Sa lumière met', minLum < 60 ? Math.round(minLum) + ' min' : Math.floor(minLum / 60) + ' h ' + Math.round(minLum % 60) + ' min']);
      lignes.push(['Magnitude', A.planetMagnitude(pl.id, jd).toFixed(1).replace('.', ',')]);
      lignes = lignes.concat(riseSetTxt(function (j) { return A.planet(pl.id, j); }));
      lien = 'systeme-solaire.html#' + pl.id;
    } else if (sel.type === 'lune') {
      var ph = A.moonPhase(d), lu = A.moon(jd), hl = horizontal(lu.ra, lu.dec, jd);
      titre = 'La Lune'; type = ph.emoji + ' ' + ph.name;
      lignes.push(['Position', direction(hl.az) + ', ' + hauteurTexte(hl.alt)]);
      lignes.push(['Éclairée à', Math.round(ph.illumination * 100) + ' %']);
      lignes.push(['Âge', ph.age.toFixed(1).replace('.', ',') + ' jours']);
      lignes.push(['Distance', Math.round(ph.distance).toLocaleString('fr-FR') + ' km']);
      lignes = lignes.concat(riseSetTxt(function (j) { return A.moon(j); }));
      texte = 'Notre unique satellite naturel. Aux jumelles, observe la ligne entre ombre et lumière : c\'est là que les cratères ressortent le mieux.';
      lien = 'lune.html';
    } else if (sel.type === 'soleil') {
      titre = 'Le Soleil'; type = 'Notre étoile';
      texte = '⚠️ Ne regarde jamais le Soleil directement, ni à l\'œil nu, ni avec des jumelles : tu risques de perdre la vue en quelques secondes.';
      lignes = riseSetTxt(function (j) { return A.sun(j); });
    } else if (sel.type === 'constellation') {
      var co = sel.c;
      titre = co.nom; type = 'Constellation · ' + co.latin + ' · ' + co.saison;
      texte = co.mythe;
      lignes.push(['Hémisphère', co.hemi]);
      lignes.push(['Repère', co.astuce]);
      lien = 'constellations.html#' + co.id;
    }
    box.innerHTML = '<h3>Sélection</h3><p class="nom"></p><div class="type"></div><p class="texte"></p><table class="table-mini"></table>' +
      (lien ? '<p style="margin:12px 0 0"><a href="' + lien + '">En savoir plus →</a></p>' : '');
    box.querySelector('.nom').textContent = titre;
    box.querySelector('.type').textContent = type;
    box.querySelector('.texte').textContent = texte;
    var tb = box.querySelector('table');
    lignes.forEach(function (l) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td></td>';
      tr.children[0].textContent = l[0]; tr.children[1].textContent = l[1];
      if (l[0] === 'Repère') { tr.children[1].style.fontWeight = '400'; tr.children[1].style.textAlign = 'left'; tr.children[1].style.paddingLeft = '12px'; }
      tb.appendChild(tr);
    });
  }

  /* ---------- Interactions : glisser, pincer, toucher ---------- */
  var pointeurs = {}, depart = null, pinch = null, bouge = false;
  cv.addEventListener('pointerdown', function (e) {
    cv.setPointerCapture(e.pointerId);
    pointeurs[e.pointerId] = { x: e.offsetX, y: e.offsetY };
    var ids = Object.keys(pointeurs);
    if (ids.length === 1) { depart = { x: e.offsetX, y: e.offsetY, panX: etat.panX, panY: etat.panY }; bouge = false; }
    if (ids.length === 2) {
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: etat.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, panX: etat.panX, panY: etat.panY };
      bouge = true;
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!pointeurs[e.pointerId]) return;
    pointeurs[e.pointerId] = { x: e.offsetX, y: e.offsetY };
    var ids = Object.keys(pointeurs);
    if (ids.length === 2 && pinch) {
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      var nz = Math.max(1, Math.min(8, pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      zoomAutour(pinch.mx, pinch.my, nz, pinch.zoom, pinch.panX, pinch.panY);
    } else if (ids.length === 1 && depart) {
      var dx = e.offsetX - depart.x, dy = e.offsetY - depart.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) bouge = true;
      if (bouge && etat.zoom > 1) { etat.panX = depart.panX + dx; etat.panY = depart.panY + dy; borner(); planifier(); }
    }
  });
  function finPointeur(e) {
    if (!pointeurs[e.pointerId]) return;
    delete pointeurs[e.pointerId];
    if (Object.keys(pointeurs).length < 2) pinch = null;
    if (Object.keys(pointeurs).length === 0) {
      if (!bouge && e.type === 'pointerup') toucher(e.offsetX, e.offsetY);
      depart = null;
    }
  }
  cv.addEventListener('pointerup', finPointeur);
  cv.addEventListener('pointercancel', finPointeur);
  cv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var nz = Math.max(1, Math.min(8, etat.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    zoomAutour(e.offsetX, e.offsetY, nz, etat.zoom, etat.panX, etat.panY);
  }, { passive: false });

  function zoomAutour(mx, my, nz, z0, px0, py0) {
    // garder le point (mx, my) fixe à l'écran
    var bx = (mx - cx - px0) / z0, by = (my - cy - py0) / z0;
    etat.zoom = nz;
    etat.panX = mx - cx - bx * nz; etat.panY = my - cy - by * nz;
    borner(); planifier();
  }
  function borner() {
    var max = R * (etat.zoom - 1) + 20;
    etat.panX = Math.max(-max, Math.min(max, etat.panX));
    etat.panY = Math.max(-max, Math.min(max, etat.panY));
    if (etat.zoom === 1) { etat.panX = 0; etat.panY = 0; }
  }
  function toucher(x, y) {
    var meilleur = null, md = Infinity;
    cibles.forEach(function (c) {
      var d = Math.hypot(c.x - x, c.y - y);
      if (d <= c.r && d - c.prio * 2 < md) { md = d - c.prio * 2; meilleur = c; }
    });
    if (meilleur) {
      selectionner(meilleur);
      if (window.innerWidth < 960) NE.toast((meilleur.type === 'etoile' ? K.etoiles[meilleur.id][3] : meilleur.type === 'planete' ? meilleur.pl.nom : meilleur.type === 'constellation' ? meilleur.c.nom : meilleur.type === 'lune' ? 'La Lune' : 'Le Soleil') + ' · détails plus bas ↓');
    }
  }
  document.getElementById('zoom-plus').addEventListener('click', function () { zoomAutour(cx, cy, Math.min(8, etat.zoom * 1.4), etat.zoom, etat.panX, etat.panY); });
  document.getElementById('zoom-moins').addEventListener('click', function () { zoomAutour(cx, cy, Math.max(1, etat.zoom / 1.4), etat.zoom, etat.panX, etat.panY); });
  document.getElementById('zoom-reset').addEventListener('click', function () { etat.zoom = 1; etat.panX = 0; etat.panY = 0; planifier(); });

  /* ---------- Contrôles ---------- */
  var inDate = document.getElementById('date'), inHeure = document.getElementById('heure'), curseur = document.getElementById('decalage');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function majChamps() {
    var d = dateCourante();
    inDate.value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    inHeure.value = pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function depuisChamps() {
    if (!inDate.value || !inHeure.value) return;
    var p = inDate.value.split('-'), h = inHeure.value.split(':');
    etat.base = new Date(+p[0], +p[1] - 1, +p[2], +h[0], +h[1]);
    etat.decalage = 0; curseur.value = 0;
    planifier();
  }
  inDate.addEventListener('change', depuisChamps);
  inHeure.addEventListener('change', depuisChamps);
  curseur.addEventListener('input', function () { etat.decalage = +curseur.value; majChamps(); planifier(); });
  document.getElementById('voir-nuit').addEventListener('click', function () {
    var d = dateCourante(), minuit = new Date(d); minuit.setHours(0, 0, 0, 0);
    var rs = A.riseSet(function (jd) { return A.sun(jd); }, etat.lieu.lat, etat.lieu.lon, minuit, -0.833);
    var cible = rs.set ? new Date(rs.set.getTime() + 105 * 60000) : new Date(minuit.getTime() + 22 * 3600000);
    etat.base = cible; etat.decalage = 0; curseur.value = 0; majChamps(); planifier();
    NE.toast('🌙 Le ciel ' + (rs.set ? '1 h 45 après le coucher du Soleil' : 'à 22 h'));
  });
  document.getElementById('maintenant').addEventListener('click', function () {
    etat.base = new Date(); etat.decalage = 0; curseur.value = 0; majChamps(); planifier();
  });
  var btnLecture = document.getElementById('lecture');
  btnLecture.addEventListener('click', function () {
    etat.lecture = !etat.lecture;
    btnLecture.textContent = etat.lecture ? '⏸ Pause' : '▶ Accéléré';
    btnLecture.setAttribute('aria-pressed', etat.lecture ? 'true' : 'false');
    if (etat.lecture) animer();
  });
  var dernierT = 0;
  function animer(t) {
    if (!etat.lecture) return;
    if (t && dernierT) {
      etat.base = new Date(etat.base.getTime() + Math.min(100, t - dernierT) * 60 * 1000); // 1 s réelle = 1 h
      majChamps(); dessiner();
    }
    dernierT = t || 0;
    requestAnimationFrame(animer);
  }

  document.querySelectorAll('#orient button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#orient button').forEach(function (x) { x.classList.remove('actif'); });
      b.classList.add('actif');
      etat.orient = +b.getAttribute('data-az');
      planifier();
    });
  });
  Object.keys(opts).forEach(function (k) {
    opts[k].addEventListener('change', function () {
      if (k === 'nuit') document.documentElement.classList.toggle('mode-nuit', opts.nuit.checked);
      planifier();
    });
  });

  // Ville
  var select = document.getElementById('ville');
  function remplirVilles() {
    select.innerHTML = '';
    var connue = false;
    NE.VILLES.forEach(function (v) {
      var o = document.createElement('option'); o.value = v[0]; o.textContent = v[0];
      if (v[0] === etat.lieu.nom) { o.selected = true; connue = true; }
      select.appendChild(o);
    });
    if (!connue) {
      var o = document.createElement('option'); o.value = '__perso'; o.textContent = etat.lieu.nom; o.selected = true;
      select.insertBefore(o, select.firstChild);
    }
  }
  remplirVilles();
  select.addEventListener('change', function () {
    var v = NE.VILLES.filter(function (x) { return x[0] === select.value; })[0];
    if (!v) return;
    etat.lieu = { nom: v[0], lat: v[1], lon: v[2] }; NE.enregistrerLieu(etat.lieu);
    // dans l'hémisphère sud, on regarde plutôt vers le nord
    choisirOrient(etat.lieu.lat < 0 ? 0 : 180);
    planifier();
  });
  document.getElementById('me-localiser').addEventListener('click', function () {
    if (!navigator.geolocation) { NE.toast('La localisation n\'est pas disponible.'); return; }
    navigator.geolocation.getCurrentPosition(function (p) {
      etat.lieu = { nom: 'Ma position', lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) };
      NE.enregistrerLieu(etat.lieu); remplirVilles(); planifier(); NE.toast('Position trouvée ✓');
    }, function () { NE.toast('Impossible de te localiser.'); }, { timeout: 10000 });
  });
  function choisirOrient(az) {
    etat.orient = az;
    document.querySelectorAll('#orient button').forEach(function (x) { x.classList.toggle('actif', +x.getAttribute('data-az') === az); });
  }
  if (etat.lieu.lat < 0) choisirOrient(0);

  // Lien direct vers un astre : carte.html#mars, #lune, #orion…
  function depuisAncre() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    var pl = PLANETES.filter(function (p) { return p.id === h; })[0];
    if (pl) etat.selection = { type: 'planete', pl: pl };
    else if (h === 'lune') etat.selection = { type: 'lune' };
    else if (K.etoiles[h]) etat.selection = { type: 'etoile', id: h };
    else {
      var c = K.constellations.filter(function (x) { return x.id === h; })[0];
      if (c) etat.selection = { type: 'constellation', c: c };
    }
  }
  depuisAncre();

  var attente = false;
  function planifier() {
    if (attente) return;
    attente = true;
    requestAnimationFrame(function () { attente = false; dessiner(); });
  }
  window.addEventListener('resize', planifier);
  majChamps();
  dessiner();
  // mise à jour toutes les 30 s quand on suit l'heure réelle
  setInterval(function () {
    if (!etat.lecture && etat.decalage === 0 && Math.abs(new Date() - etat.base) < 120000) { etat.base = new Date(); majChamps(); dessiner(); }
  }, 30000);
})();
