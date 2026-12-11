/* Majorelle Arcade — Lanternes (réflexes) */
{
  const A = window.Arcade;
  const cv = document.getElementById('cv');
  let W = 0, H = 0, pret = false;
  const ctx = A.preparerCanvas(cv, (w, h) => { W = w; H = h; if (pret) { placer(); if (!enCours) dessiner(0); } });

  const VIGNETTE = '<svg viewBox="0 0 100 100"><circle cx="50" cy="56" r="40" fill="#ffb820" opacity=".35"/><path d="M50 4v14" stroke="#e8d3a0" stroke-width="3"/><path d="M36 30l14-12 14 12z" fill="#c78400"/><path d="M34 30h32l6 34-22 18-22-18z" fill="#ffd36e"/><path d="M42 40h16M40 52h20M44 64h12" stroke="#c4532d" stroke-width="4" stroke-linecap="round"/><path d="M42 82h16l-8 10z" fill="#c78400"/></svg>';
  const VERRES = ['#ffb820', '#ff6f9c', '#22c29a', '#6f9bff', '#e2603a'];
  const DUREE = 45;

  let cases = [], cols = 3, lignes = 4, enCours = false, enPause = false;
  let score, combo, meilleurCombo, vies, temps, attente, tps, textes, touches, rates, secousse, dernier = 0;

  function placer() {
    const paysage = W > H * 1.1;
    cols = paysage ? 5 : 3; lignes = paysage ? 2 : 4;
    const haut = 70, marge = 14;
    const cw = (W - marge * 2) / cols, ch = (H - haut - marge) / lignes;
    const anciennes = cases;
    cases = [];
    for (let i = 0; i < cols * lignes; i++) {
      const c = anciennes[i] || { etat: 'eteinte', t: 0, vie: 0, coul: VERRES[i % VERRES.length], anim: 0 };
      c.x = marge + (i % cols + 0.5) * cw; c.y = haut + (Math.floor(i / cols) + 0.5) * ch;
      c.r = Math.min(cw, ch) * 0.34;
      cases.push(c);
    }
  }

  function reinit() {
    score = 0; combo = 0; meilleurCombo = 0; vies = 3; temps = DUREE; attente = 0.6; tps = 0; textes = []; touches = 0; rates = 0; secousse = 0;
    placer();
    cases.forEach(c => { c.etat = 'eteinte'; c.t = 0; c.vie = 0; });
  }

  function allumer() {
    const libres = cases.filter(c => c.etat === 'eteinte' && c.anim <= 0);
    if (!libres.length) return;
    const c = libres[Math.floor(Math.random() * libres.length)];
    const prog = Math.min(1, tps / DUREE);
    const r = Math.random();
    c.etat = r < 0.07 + prog * 0.12 ? 'petard' : r < 0.17 + prog * 0.12 ? 'doree' : r < 0.21 + prog * 0.1 ? 'sablier' : 'allumee';
    c.vie = c.etat === 'petard' ? 1.6 : c.etat === 'doree' ? 0.75 : (1.35 - prog * 0.6);
    c.t = 0; c.max = c.vie;
    c.coul = VERRES[Math.floor(Math.random() * VERRES.length)];
  }

  function multiplicateur() { return Math.min(5, 1 + Math.floor(combo / 6)); }

  cv.addEventListener('pointerdown', e => {
    if (!enCours || enPause) return;
    e.preventDefault();
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let cible = null, md = Infinity;
    cases.forEach(c => { const d = Math.hypot(c.x - x, c.y - y); if (d < c.r * 1.35 && d < md) { md = d; cible = c; } });
    if (!cible) return;
    if (cible.etat === 'eteinte') { if (combo > 2) flottant(cible, 'Combo perdu', '#b9b4e8'); combo = 0; A.son('mauvais'); return; }
    if (cible.etat === 'petard') {
      vies--; combo = 0; secousse = 0.35; A.son('boum'); A.vibrer([80, 50, 80]);
      flottant(cible, '−1 vie', '#ff6f6f');
    } else if (cible.etat === 'sablier') {
      temps = Math.min(DUREE + 15, temps + 4); A.son('piece'); flottant(cible, '+4 s', '#5ff0c8');
    } else {
      combo++; meilleurCombo = Math.max(meilleurCombo, combo); touches++;
      const gain = (cible.etat === 'doree' ? 30 : 10) * multiplicateur();
      score += gain; A.son(cible.etat === 'doree' ? 'piece' : 'bon'); A.vibrer(10);
      flottant(cible, '+' + gain, cible.etat === 'doree' ? '#ffd36e' : '#fff6e6');
    }
    cible.etat = 'eteinte'; cible.anim = 0.25; cible.flash = 0.25;
    coque.score(score);
    if (vies <= 0) terminer();
  });

  function flottant(c, txt, coul) { textes.push({ x: c.x, y: c.y - c.r, txt, coul, t: 0 }); }

  function boucle(t) {
    if (!enCours) return;
    const dt = dernier ? Math.min(0.05, (t - dernier) / 1000) : 0;
    dernier = t;
    if (!enPause) maj(dt);
    dessiner(t);
    requestAnimationFrame(boucle);
  }

  function maj(dt) {
    tps += dt; temps -= dt;
    if (temps <= 0) { temps = 0; terminer(); return; }
    attente -= dt;
    if (attente <= 0) {
      allumer();
      const prog = Math.min(1, tps / DUREE);
      attente = 0.62 - prog * 0.36 + Math.random() * 0.2;
      if (prog > 0.5 && Math.random() < 0.3) allumer();
    }
    cases.forEach(c => {
      c.anim = Math.max(0, c.anim - dt); c.flash = Math.max(0, (c.flash || 0) - dt);
      if (c.etat !== 'eteinte') {
        c.t += dt;
        if (c.t >= c.vie) {
          if (c.etat === 'allumee' || c.etat === 'doree') { if (combo > 2) flottant(c, 'Trop tard', '#b9b4e8'); combo = 0; rates++; }
          c.etat = 'eteinte'; c.anim = 0.2;
        }
      }
    });
    textes.forEach(x => { x.t += dt; x.y -= 50 * dt; });
    textes = textes.filter(x => x.t < 0.9);
    secousse = Math.max(0, secousse - dt);
  }

  function terminer() {
    if (!enCours) return;
    enCours = false;
    const precision = touches + rates ? Math.round(touches / (touches + rates) * 100) : 0;
    setTimeout(() => coque.fin({
      score, xp: 8 + score / 15,
      titre: vies <= 0 ? 'Boum ! Trop de pétards' : score > 1500 ? 'Mains de lumière !' : 'Le temps est écoulé',
      details: [touches + ' lanternes', 'combo max ×' + meilleurCombo, precision + ' % de précision']
    }), 350);
  }

  /* ---------- Dessin ---------- */
  function dessiner(t) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (secousse > 0) ctx.translate((Math.random() - 0.5) * 16 * secousse, (Math.random() - 0.5) * 16 * secousse);

    // barre de temps et vies
    const prog = temps / DUREE;
    ctx.fillStyle = 'rgba(255,255,255,.1)'; arrondi(16, 16, W - 32, 12, 6); ctx.fill();
    ctx.fillStyle = temps < 8 ? '#e2603a' : '#ffb820'; arrondi(16, 16, Math.max(12, (W - 32) * Math.min(1, prog)), 12, 6); ctx.fill();
    ctx.font = '800 18px "Baloo 2", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff6e6';
    ctx.fillText(Math.ceil(temps) + ' s', 16, 52);
    ctx.textAlign = 'center';
    if (combo >= 3) { ctx.fillStyle = '#ffd36e'; ctx.fillText('Combo ' + combo + (multiplicateur() > 1 ? '  ×' + multiplicateur() : ''), W / 2, 52); }
    ctx.textAlign = 'right';
    for (let v = 0; v < 3; v++) coeur(W - 22 - v * 26, 45, v < vies);

    // cordes
    cases.forEach(c => {
      ctx.strokeStyle = 'rgba(232,211,160,.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(c.x, c.y - c.r * 1.6); ctx.lineTo(c.x, c.y - c.r * 1.05); ctx.stroke();
    });
    cases.forEach(c => lanterne(c, t));

    textes.forEach(x => {
      ctx.globalAlpha = 1 - x.t / 0.9; ctx.fillStyle = x.coul; ctx.textAlign = 'center';
      ctx.font = '800 22px "Baloo 2", sans-serif'; ctx.fillText(x.txt, x.x, x.y);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function lanterne(c, t) {
    const r = c.r, x = c.x, y = c.y + Math.sin(t / 700 + c.x) * 2;
    const allume = c.etat !== 'eteinte';
    const coul = c.etat === 'doree' ? '#ffe27a' : c.etat === 'petard' ? '#ff4b3e' : c.etat === 'sablier' ? '#5ff0c8' : c.coul;
    if (allume) {
      const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r * 1.7);
      g.addColorStop(0, hexA(coul, 0.55)); g.addColorStop(1, hexA(coul, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
    }
    if (c.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + c.flash * 2 + ')'; ctx.beginPath(); ctx.arc(x, y, r * (1.6 - c.flash * 2), 0, Math.PI * 2); ctx.fill(); }

    if (c.etat === 'petard') {
      // pétard rouge à mèche
      ctx.fillStyle = '#c62828'; arrondi(x - r * 0.38, y - r * 0.7, r * 0.76, r * 1.5, r * 0.18); ctx.fill();
      ctx.fillStyle = '#fff6e6'; ctx.fillRect(x - r * 0.38, y - r * 0.1, r * 0.76, r * 0.22);
      ctx.strokeStyle = '#e8d3a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - r * 0.7); ctx.quadraticCurveTo(x + r * 0.3, y - r, x + r * 0.1, y - r * 1.15); ctx.stroke();
      for (let k = 0; k < 5; k++) { const a = Math.random() * 6.28, d = Math.random() * r * 0.25; ctx.fillStyle = k % 2 ? '#ffd36e' : '#fff'; ctx.fillRect(x + r * 0.1 + Math.cos(a) * d, y - r * 1.15 + Math.sin(a) * d, 3, 3); }
      ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(r * 0.42) + 'px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x, y + r * 0.55);
    } else {
      // dôme
      ctx.fillStyle = allume ? '#c78400' : '#5a4a8a';
      ctx.beginPath(); ctx.moveTo(x - r * 0.62, y - r * 0.62); ctx.lineTo(x, y - r * 1.08); ctx.lineTo(x + r * 0.62, y - r * 0.62); ctx.fill();
      // corps en verre
      ctx.fillStyle = allume ? coul : '#2f2770';
      ctx.beginPath();
      ctx.moveTo(x - r * 0.66, y - r * 0.62); ctx.lineTo(x + r * 0.66, y - r * 0.62);
      ctx.lineTo(x + r * 0.8, y + r * 0.3); ctx.lineTo(x, y + r * 0.9); ctx.lineTo(x - r * 0.8, y + r * 0.3); ctx.closePath(); ctx.fill();
      // ferronnerie ajourée
      ctx.strokeStyle = allume ? 'rgba(120,60,0,.55)' : '#463a85'; ctx.lineWidth = Math.max(2, r * 0.06);
      ctx.beginPath();
      ctx.moveTo(x, y - r * 0.62); ctx.lineTo(x, y + r * 0.9);
      ctx.moveTo(x - r * 0.72, y - r * 0.15); ctx.lineTo(x + r * 0.72, y - r * 0.15);
      ctx.moveTo(x - r * 0.8, y + r * 0.3); ctx.lineTo(x + r * 0.8, y + r * 0.3);
      ctx.stroke();
      ctx.fillStyle = allume ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.08)';
      [[-0.35, -0.38], [0.35, -0.38], [-0.4, 0.08], [0.4, 0.08], [0, 0.55]].forEach(p => { ctx.beginPath(); ctx.arc(x + p[0] * r, y + p[1] * r, r * 0.07, 0, Math.PI * 2); ctx.fill(); });
      // pointe
      ctx.fillStyle = allume ? '#c78400' : '#5a4a8a';
      ctx.beginPath(); ctx.arc(x, y + r * 0.98, r * 0.1, 0, Math.PI * 2); ctx.fill();
      if (c.etat === 'sablier') {
        ctx.fillStyle = '#0c3b30'; ctx.font = '800 ' + Math.round(r * 0.5) + 'px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('+4', x, y + r * 0.2);
      }
    }
    // anneau de temps restant
    if (allume) {
      const reste = 1 - c.t / c.vie;
      ctx.strokeStyle = c.etat === 'petard' ? 'rgba(255,90,80,.8)' : 'rgba(255,246,230,.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y + r * 0.05, r * 1.25, -Math.PI / 2, -Math.PI / 2 + reste * Math.PI * 2); ctx.stroke();
    }
  }

  function coeur(x, y, plein) {
    ctx.fillStyle = plein ? '#ff6f9c' : 'rgba(255,255,255,.15)';
    ctx.beginPath(); ctx.moveTo(x, y + 6);
    ctx.bezierCurveTo(x - 12, y - 3, x - 7, y - 13, x, y - 6);
    ctx.bezierCurveTo(x + 7, y - 13, x + 12, y - 3, x, y + 6); ctx.fill();
  }
  function arrondi(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  const coque = new A.Coque({
    id: 'lanternes', libelleScore: 'Points', vignette: VIGNETTE,
    regles: [
      'Touche les <b>lanternes allumées</b> avant que leur cercle se vide.',
      'Les lanternes <b>dorées</b> valent 3 fois plus ; les vertes <b>+4</b> donnent du temps.',
      'Ne touche <b>jamais les pétards rouges</b> : 3 erreurs et c\'est fini.',
      'Enchaîne sans rater pour monter le <b>multiplicateur</b> de combo (jusqu\'à ×5).'
    ],
    demarrer() { reinit(); enCours = true; enPause = false; dernier = 0; requestAnimationFrame(boucle); },
    pause() { enPause = true; },
    reprendre() { enPause = false; dernier = 0; }
  });

  reinit(); pret = true;
  // décor d'accueil : quelques lanternes allumées
  [1, 4, 6, 10].forEach(i => { if (cases[i]) { cases[i].etat = 'allumee'; cases[i].vie = 99; cases[i].t = 0; } });
  dessiner(0);
  window.__lanternes = () => cases.map(c => ({ x: c.x, y: c.y, etat: c.etat }));
}
