/* Majorelle Arcade — Zellige (casse-tête de carreaux à relier) */
{
  const A = window.Arcade;
  const cv = document.getElementById('cv');
  const N = 1, E = 2, S = 4, O = 8;
  const DIRS = [[N, 0, -1, S], [E, 1, 0, O], [S, 0, 1, N], [O, -1, 0, E]];

  let W = 0, H = 0, pret = false;
  let taille = 4, grille = [], source = 0, coups = 0, par = 0, mode = 'aventure', graine = '', niveauJeu = 1;
  let allumees = new Set(), gagne = false, debutT = 0, finT = 0, tAnim = 0, enCours = false;
  let geo = { x: 0, y: 0, c: 40 };

  const ctx = A.preparerCanvas(cv, (w, h) => { W = w; H = h; if (pret) dessiner(); });

  const VIGNETTE = '<svg viewBox="0 0 100 100"><rect x="6" y="6" width="88" height="88" rx="16" fill="#2a2390"/><path d="M50 50H94M50 50V6M50 50V94" stroke="#0f8f74" stroke-width="14" stroke-linecap="round"/><path d="M50 50H94M50 50V6M50 50V94" stroke="#5ff0c8" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="50" r="16" fill="#4a7dff"/><circle cx="50" cy="50" r="8" fill="#cfe6ff"/></svg>';

  function niveauCourant() { return (A.profil.stats.zelligeNiv) || 1; }
  function tailleNiveau(n) { return n <= 2 ? 4 : n <= 5 ? 5 : n <= 9 ? 6 : n <= 14 ? 7 : 8; }

  function tourner(m, k) { k = ((k % 4) + 4) % 4; for (let i = 0; i < k; i++) m = ((m << 1) | (m >> 3)) & 15; return m; }
  function masque(t) { return tourner(t.base, t.rot); }

  /* ---------- Génération : arbre couvrant aléatoire (Prim) ---------- */
  function generer(n, g) {
    const rnd = A.hasard(g);
    const base = new Array(n * n).fill(0);
    const dans = new Array(n * n).fill(false);
    const centre = Math.floor(n / 2) * n + Math.floor(n / 2);
    dans[centre] = true;
    let bords = [];
    const ajouter = i => {
      const x = i % n, y = Math.floor(i / n);
      DIRS.forEach(d => { const nx = x + d[1], ny = y + d[2]; if (nx >= 0 && ny >= 0 && nx < n && ny < n && !dans[ny * n + nx]) bords.push([i, ny * n + nx, d[0], d[3]]); });
    };
    ajouter(centre);
    while (bords.length) {
      const k = Math.floor(rnd() * bords.length);
      const [a, b, da, db] = bords[k];
      bords.splice(k, 1);
      if (dans[b]) continue;
      dans[b] = true; base[a] |= da; base[b] |= db;
      ajouter(b);
    }
    const tuiles = base.map(m => {
      const rot = Math.floor(rnd() * 4);
      return { base: m, rot, angle: rot * 90, depart: rot * 90, t0: 0 };
    });
    // s'assurer que la grille n'est pas déjà résolue
    if (tuiles.every(t => masque(t) === t.base)) { const t = tuiles.find(t => t.base !== 15 && t.base !== 5 && t.base !== 10); t.rot = (t.rot + 1) % 4; t.angle = t.depart = t.rot * 90; }
    // coups minimum
    par = tuiles.reduce((s, t) => {
      const periode = t.base === 15 ? 1 : (t.base === 5 || t.base === 10) ? 2 : 4;
      return s + ((4 - t.rot) % 4) % periode;
    }, 0);
    return { tuiles, centre };
  }

  function propager() {
    allumees = new Set([source]);
    const file = [source];
    while (file.length) {
      const i = file.shift(), x = i % taille, y = Math.floor(i / taille), m = masque(grille[i]);
      DIRS.forEach(d => {
        if (!(m & d[0])) return;
        const nx = x + d[1], ny = y + d[2];
        if (nx < 0 || ny < 0 || nx >= taille || ny >= taille) return;
        const j = ny * taille + nx;
        if (!allumees.has(j) && (masque(grille[j]) & d[3])) { allumees.add(j); file.push(j); }
      });
    }
  }
  function estResolu() {
    if (allumees.size !== taille * taille) return false;
    for (let i = 0; i < grille.length; i++) {
      const x = i % taille, y = Math.floor(i / taille), m = masque(grille[i]);
      for (const d of DIRS) {
        if (!(m & d[0])) continue;
        const nx = x + d[1], ny = y + d[2];
        if (nx < 0 || ny < 0 || nx >= taille || ny >= taille) return false;
        if (!(masque(grille[ny * taille + nx]) & d[3])) return false;
      }
    }
    return true;
  }

  function nouvellePartie(option) {
    if (option === 'defi') { mode = 'defi'; graine = 'zellige-jour-' + A.jourCle(); taille = 7; }
    else if (option === 'suite' || option === 'aventure' || !graine) { mode = 'aventure'; niveauJeu = niveauCourant(); graine = 'zellige-niv-' + niveauJeu; taille = tailleNiveau(niveauJeu); }
    // sinon : on recommence la même grille
    const g = generer(taille, graine);
    grille = g.tuiles; source = g.centre;
    coups = 0; gagne = false; debutT = performance.now(); finT = 0;
    propager();
    coque.score(0);
    enCours = true;
  }

  /* ---------- Saisie ---------- */
  cv.addEventListener('pointerdown', e => {
    if (!enCours || gagne || coque.enPause) return;
    const r = cv.getBoundingClientRect();
    const x = e.clientX - r.left - geo.x, y = e.clientY - r.top - geo.y;
    const cx = Math.floor(x / geo.c), cy = Math.floor(y / geo.c);
    if (cx < 0 || cy < 0 || cx >= taille || cy >= taille) return;
    const t = grille[cy * taille + cx];
    t.depart = t.angle; t.rot = (t.rot + 1) % 4; t.t0 = performance.now();
    coups++; coque.score(coups);
    A.son('tourne');
    const avant = allumees.size;
    propager();
    if (allumees.size > avant) A.vibrer(8);
    if (estResolu()) gagner();
  });

  function gagner() {
    gagne = true; finT = performance.now();
    const secondes = Math.round((finT - debutT) / 1000);
    const etoiles = coups <= par ? 3 : coups <= par * 1.5 + 2 ? 2 : 1;
    setTimeout(() => {
      enCours = false;
      const det = [coups + ' coups (minimum ' + par + ')', secondes + ' s', '★'.repeat(etoiles) + '☆'.repeat(3 - etoiles)];
      if (mode === 'defi') {
        const deja = A.profil.defi.jour === A.jourCle();
        const hier = A.jourCle(new Date(Date.now() - 86400000));
        const serie = deja ? A.profil.defi.serie : (A.profil.defi.jour === hier ? A.profil.defi.serie + 1 : 1);
        coque.fin({ score: 0, sansRecord: true, gagne: true, affiche: '★'.repeat(etoiles), xp: 20 + etoiles * 5, defi: !deja,
          titre: 'Défi du jour réussi !', texte: deja ? 'Tu l\'avais déjà réussi aujourd\'hui. Reviens demain pour un nouveau motif.' : 'Bonus de 50 XP. Série : ' + serie + ' jour' + (serie > 1 ? 's' : '') + ' de suite.',
          details: det, boutonSuite: 'Mode aventure →' });
      } else {
        A.profil.stats.zelligeNiv = niveauJeu + 1;
        coque.fin({ score: niveauJeu, gagne: true, affiche: 'Niveau ' + niveauJeu, xp: 10 + taille * 3 + etoiles * 4,
          titre: etoiles === 3 ? 'Parfait, maître artisan !' : 'Motif terminé !', texte: 'Le niveau ' + (niveauJeu + 1) + ' t\'attend' + (tailleNiveau(niveauJeu + 1) > taille ? ', sur une grille plus grande.' : '.'),
          details: det, boutonSuite: 'Niveau ' + (niveauJeu + 1) + ' →' });
      }
    }, 1300);
    A.son('gagne'); A.vibrer([30, 40, 30]);
  }

  /* ---------- Dessin ---------- */
  function dessiner() {
    const t = performance.now();
    ctx.clearRect(0, 0, W, H);
    const haut = 56;
    const dispo = Math.min(W - 24, H - haut - 24);
    geo.c = Math.floor(dispo / taille);
    const tot = geo.c * taille;
    geo.x = Math.round((W - tot) / 2); geo.y = Math.round(haut + (H - haut - tot) / 2);

    // bandeau d'infos
    ctx.fillStyle = '#fff6e6'; ctx.textAlign = 'center';
    ctx.font = '800 20px "Baloo 2", sans-serif';
    ctx.fillText(mode === 'defi' ? 'Défi du jour' : 'Niveau ' + niveauJeu, W / 2, 30);
    ctx.font = '700 13px Nunito, sans-serif'; ctx.fillStyle = '#b9b4e8';
    const sec = Math.floor(((finT || t) - debutT) / 1000);
    ctx.fillText(taille + ' × ' + taille + '  ·  minimum ' + par + ' coups  ·  ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'), W / 2, 50);

    // cadre
    ctx.fillStyle = '#0c0930';
    arrondi(geo.x - 8, geo.y - 8, tot + 16, tot + 16, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(255,184,32,.45)'; ctx.lineWidth = 2; ctx.stroke();

    const c = geo.c;
    grille.forEach((tu, i) => {
      const x = geo.x + (i % taille) * c, y = geo.y + Math.floor(i / taille) * c;
      // animation de rotation
      const cible = tu.depart + (((tu.rot * 90 - tu.depart) % 360) + 360) % 360;
      const k = Math.min(1, (t - tu.t0) / 140);
      tu.angle = tu.t0 ? tu.depart + (cible - tu.depart) * (1 - Math.pow(1 - k, 3)) : tu.rot * 90;
      if (k >= 1 && tu.t0) { tu.depart = tu.angle = tu.rot * 90; tu.t0 = 0; }
      const allume = allumees.has(i);

      // fond du carreau
      const g = ctx.createLinearGradient(x, y, x + c, y + c);
      g.addColorStop(0, gagne ? '#3a2fb0' : '#2b2392'); g.addColorStop(1, gagne ? '#251c8a' : '#1d1770');
      ctx.fillStyle = g; arrondi(x + 2, y + 2, c - 4, c - 4, c * 0.16); ctx.fill();
      // petit motif de zellige dans les coins
      ctx.fillStyle = 'rgba(255,184,32,.16)';
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(p => losange(x + 2 + p[0] * (c - 4), y + 2 + p[1] * (c - 4), c * 0.11));

      ctx.save(); ctx.translate(x + c / 2, y + c / 2); ctx.rotate(tu.angle * Math.PI / 180);
      const l = c / 2 - 1;
      const bras = [];
      if (tu.base & N) bras.push([0, -l]); if (tu.base & E) bras.push([l, 0]); if (tu.base & S) bras.push([0, l]); if (tu.base & O) bras.push([-l, 0]);
      ctx.lineCap = 'round';
      // canal extérieur
      ctx.strokeStyle = allume ? (gagne ? '#c78400' : '#0f8f74') : '#3f37a8'; ctx.lineWidth = c * 0.3;
      ctx.beginPath(); bras.forEach(b => { ctx.moveTo(0, 0); ctx.lineTo(b[0], b[1]); }); ctx.stroke();
      // eau
      ctx.strokeStyle = allume ? (gagne ? '#ffd36e' : '#5ff0c8') : '#5b52c8'; ctx.lineWidth = c * 0.13;
      if (allume) { ctx.setLineDash([c * 0.12, c * 0.1]); ctx.lineDashOffset = -t / 40; }
      ctx.beginPath(); bras.forEach(b => { ctx.moveTo(0, 0); ctx.lineTo(b[0], b[1]); }); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const cx = x + c / 2, cy = y + c / 2;
      if (i === source) {
        ctx.fillStyle = '#ffb820'; etoile8(cx, cy, c * 0.32);
        ctx.fillStyle = '#4a7dff'; ctx.beginPath(); ctx.arc(cx, cy, c * 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(220,240,255,.9)'; ctx.lineWidth = 2;
        const ph = (t / 900) % 1;
        ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(cx, cy, c * 0.06 + ph * c * 0.13, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
      } else if ([N, E, S, O].includes(tu.base)) {
        // extrémité : une fleur qui s'ouvre quand l'eau arrive
        if (allume) {
          ctx.fillStyle = gagne ? '#ffffff' : '#ffb820';
          for (let p = 0; p < 8; p++) { const a = p * Math.PI / 4 + t / 3000; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * c * 0.12, cy + Math.sin(a) * c * 0.12, c * 0.09, c * 0.05, a, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#e2603a'; ctx.beginPath(); ctx.arc(cx, cy, c * 0.08, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#6a62c9'; ctx.beginPath(); ctx.arc(cx, cy, c * 0.12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2b2392'; ctx.beginPath(); ctx.arc(cx, cy, c * 0.06, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = allume ? (gagne ? '#ffd36e' : '#5ff0c8') : '#5b52c8';
        ctx.beginPath(); ctx.arc(cx, cy, c * 0.09, 0, Math.PI * 2); ctx.fill();
      }
    });

    // progression
    const prog = allumees.size / (taille * taille);
    ctx.fillStyle = 'rgba(255,255,255,.1)'; arrondi(geo.x, geo.y + tot + 16, tot, 6, 3); ctx.fill();
    ctx.fillStyle = gagne ? '#ffb820' : '#22c29a'; arrondi(geo.x, geo.y + tot + 16, Math.max(6, tot * prog), 6, 3); ctx.fill();
  }

  function arrondi(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function losange(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.fill(); }
  function etoile8(x, y, r) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.rotate(Math.PI / 4); ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.restore();
  }

  function boucle() { if (pret) dessiner(); requestAnimationFrame(boucle); }

  /* ---------- Coque ---------- */
  const coque = new A.Coque({
    id: 'zellige', libelleScore: 'Coups', vignette: VIGNETTE, sansPause: true,
    regles: [
      'Touche un carreau pour le <b>faire tourner</b>.',
      'Amène l\'eau de la <b>fontaine centrale</b> jusqu\'à chaque fleur.',
      'Tous les canaux doivent être reliés, sans bout qui dépasse.',
      'Moins de coups = plus d\'étoiles et plus d\'XP.'
    ],
    libelleJouer: () => 'Niveau ' + niveauCourant(),
    choixDebut: () => {
      const fait = A.profil.defi.jour === A.jourCle();
      return '<div class="badge-gagne" style="justify-content:space-between;flex-wrap:wrap">' +
        '<div><b>' + A.icone('calendrier') + ' Défi du jour</b><br><small>' + (fait ? 'Réussi aujourd\'hui ✓ · série de ' + A.profil.defi.serie + ' jour(s)' : 'Un motif 7×7, le même pour tout le monde. +50 XP') + '</small></div>' +
        '<button class="bouton bouton-clair bouton-petit" data-action="jouer" data-option="defi">' + (fait ? 'Rejouer' : 'Relever') + '</button></div>';
    },
    demarrer(option) { nouvellePartie(option || (mode === 'aventure' && !graine ? 'aventure' : undefined)); }
  });

  // aperçu derrière l'écran d'accueil
  niveauJeu = niveauCourant(); taille = tailleNiveau(niveauJeu); graine = '';
  const ap = generer(taille, 'zellige-niv-' + niveauJeu); grille = ap.tuiles; source = ap.centre; propager(); debutT = performance.now();
  pret = true;
  requestAnimationFrame(boucle);
  // lien direct depuis l'accueil : zellige.html#defi
  if (location.hash === '#defi') coque.lancer('defi');
  // accès pour les tests automatiques
  window.__zellige = () => ({ grille, taille, geo, par });
}
