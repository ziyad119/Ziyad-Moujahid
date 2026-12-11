/* Majorelle Arcade — Dune Dash (course infinie) */
{
  const A = window.Arcade;
  const cv = document.getElementById('cv');
  const scene = document.getElementById('scene');
  let W = 0, H = 0, S = 1, LW = 800, OY = 0; // S : échelle, LW : largeur logique (hauteur logique 400)
  const LH = 400, SOL = 318;
  let enCours = false, enPause = false, mort = false;
  let j, obstacles, dattes, particules, dist, vitesse, nbDattes, prochain, tps, secousse, appui, tamponSaut, record;
  let pret = false;
  const ctx = A.preparerCanvas(cv, (w, h) => { W = w; H = h; S = Math.min(h / LH, w / 540); LW = w / S; OY = h / S - LH; if (!enCours && pret) dessiner(0); });

  const VIGNETTE = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#ffb820"/><path d="M0 72q25-14 50 0t50 0v28H0z" fill="#e2603a"/><path d="M30 64l-6-22 10 10 6-12 4 16z" fill="#fff6e6"/><ellipse cx="44" cy="66" rx="16" ry="9" fill="#f6c58a"/><circle cx="58" cy="60" r="7" fill="#f6c58a"/><path d="M54 54l2-12 6 10zM60 55l6-10 1 12z" fill="#f6c58a"/><circle cx="61" cy="59" r="1.6" fill="#2a1800"/></svg>';

  /* ---------- État ---------- */
  const GRAV = 2300;

  function reinit() {
    j = { x: 90, y: SOL, vy: 0, auSol: true, sauts: 0, tAppui: 0, tSol: 0, anim: 0 };
    obstacles = []; dattes = []; particules = [];
    dist = 0; vitesse = 330; nbDattes = 0; prochain = 500; tps = 0; secousse = 0; appui = false; tamponSaut = 0;
    record = A.profil.records.dune || 0;
  }
  reinit();
  pret = true;

  /* ---------- Contrôles ---------- */
  function presser() {
    if (!enCours || enPause) return;
    appui = true; tamponSaut = 0.12;
  }
  function relacher() { appui = false; }
  scene.addEventListener('pointerdown', e => { if (e.target === cv) { e.preventDefault(); presser(); } });
  window.addEventListener('pointerup', relacher);
  window.addEventListener('pointercancel', relacher);
  window.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowUp') && !e.repeat) { e.preventDefault(); presser(); } });
  window.addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'ArrowUp') relacher(); });

  function sauter() {
    const premier = j.auSol || j.tSol < 0.09;
    if (!premier && j.sauts >= 2) return false;
    j.vy = premier ? -800 : -680;
    j.sauts = premier ? 1 : 2;
    j.auSol = false; j.tAppui = 0; j.tSol = 1;
    A.son('saut');
    poussiere(j.x, SOL, premier ? 8 : 5, premier ? '#e9c08a' : '#fff6e6');
    return true;
  }

  /* ---------- Génération ---------- */
  function genererObstacle() {
    const r = Math.random();
    const x = LW + 60;
    const difficile = dist > 600;
    if (difficile && r < 0.18) {
      const haut = Math.random() < 0.5;
      obstacles.push({ type: 'vautour', x, y: haut ? SOL - 118 : SOL - 62, w: 46, h: 22, t: Math.random() * 6 });
    } else if (r < 0.55) {
      const h = 46 + Math.random() * 26;
      obstacles.push({ type: 'cactus', x, y: SOL - h, w: 28, h });
      if (difficile && Math.random() < 0.35) obstacles.push({ type: 'cactus', x: x + 32, y: SOL - 40, w: 24, h: 40 });
    } else if (r < 0.8) {
      obstacles.push({ type: 'rocher', x, y: SOL - 30, w: 50, h: 30 });
    } else {
      obstacles.push({ type: 'jarre', x, y: SOL - 42, w: 32, h: 42 });
    }
    // dattes en arc au-dessus
    if (Math.random() < 0.55) {
      for (let k = 0; k < 4; k++) dattes.push({ x: x - 50 + k * 34, y: SOL - 110 - Math.sin(k / 3 * Math.PI) * 50, pris: false });
    }
    const ecart = vitesse * (0.62 + Math.random() * 0.75);
    prochain = Math.max(230, ecart);
  }

  function poussiere(x, y, n, coul) {
    for (let i = 0; i < n; i++) particules.push({ x, y, vx: (Math.random() - 0.7) * 160, vy: -Math.random() * 160, v: 0.6 + Math.random() * 0.3, t: 0, c: coul, r: 2 + Math.random() * 3 });
  }

  /* ---------- Boucle ---------- */
  let dernier = 0;
  function boucle(t) {
    if (!enCours) return;
    const dt = dernier ? Math.min(0.033, (t - dernier) / 1000) : 0;
    dernier = t;
    if (!enPause) maj(dt);
    dessiner(dt);
    requestAnimationFrame(boucle);
  }

  function maj(dt) {
    tps += dt;
    vitesse = Math.min(780, 330 + tps * 9);
    const dx = vitesse * dt;
    dist += dx / 30;

    // saut (avec tampon et temps de grâce)
    if (tamponSaut > 0) { if (sauter()) tamponSaut = 0; else tamponSaut -= dt; }
    j.tAppui += dt;
    const planer = appui && j.vy < 0 && j.tAppui < 0.2;
    j.vy += GRAV * (planer ? 0.42 : 1) * dt;
    j.y += j.vy * dt;
    if (j.y >= SOL) {
      if (!j.auSol && j.vy > 400) poussiere(j.x, SOL, 6, '#e9c08a');
      j.y = SOL; j.vy = 0; j.auSol = true; j.sauts = 0; j.tSol = 0;
    } else { j.auSol = false; j.tSol += dt; }
    j.anim += dt * vitesse / 40;

    prochain -= dx;
    if (prochain <= 0) genererObstacle();

    obstacles.forEach(o => { o.x -= dx; if (o.type === 'vautour') { o.x -= 60 * dt; o.t += dt * 10; } });
    obstacles = obstacles.filter(o => o.x + o.w > -40);
    dattes.forEach(d => { d.x -= dx; });
    dattes = dattes.filter(d => d.x > -30 && !d.fini);

    // collisions (boîtes un peu réduites pour être juste)
    const bj = { x: j.x - 20, y: j.y - 34, w: 38, h: 30 };
    for (const o of obstacles) {
      const m = o.type === 'vautour' ? 6 : 5;
      if (bj.x < o.x + o.w - m && bj.x + bj.w > o.x + m && bj.y < o.y + o.h && bj.y + bj.h > o.y + m) { perdre(); return; }
    }
    dattes.forEach(d => {
      if (!d.pris && Math.abs(d.x - j.x) < 30 && Math.abs(d.y - (j.y - 20)) < 32) {
        d.pris = true; d.fini = true; nbDattes++;
        A.son('piece');
        for (let i = 0; i < 6; i++) particules.push({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220, v: 0.5, t: 0, c: '#ffd36e', r: 2.5 });
      }
    });

    particules.forEach(p => { p.t += dt; p.x += (p.vx - vitesse * 0.3) * dt; p.y += p.vy * dt; p.vy += 500 * dt; });
    particules = particules.filter(p => p.t < p.v);
    secousse = Math.max(0, secousse - dt);
    coque.score(scoreActuel());
  }

  function scoreActuel() { return Math.floor(dist) + nbDattes * 10; }

  function perdre() {
    mort = true; secousse = 0.4;
    A.son('boum'); A.vibrer([60, 40, 90]);
    poussiere(j.x, j.y - 10, 18, '#ff8a5c');
    const s = scoreActuel();
    setTimeout(() => {
      enCours = false;
      coque.fin({
        score: s, xp: 8 + s / 12,
        titre: s > 1500 ? 'Course légendaire !' : s > 600 ? 'Belle course !' : 'Le désert a gagné',
        details: [Math.floor(dist) + ' m parcourus', nbDattes + (nbDattes > 1 ? ' dattes' : ' datte')]
      });
    }, 700);
    // continuer à dessiner l'explosion
    const fin = performance.now() + 700;
    (function anim(t) { if (performance.now() < fin && !enCours) { particules.forEach(p => { p.t += 0.016; p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy += 8; }); secousse = Math.max(0, secousse - 0.016); dessiner(0); requestAnimationFrame(anim); } })();
    enCours = false;
  }

  /* ---------- Dessin ---------- */
  function melange(a, b, k) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const r = Math.round((pa >> 16) + ((pb >> 16) - (pa >> 16)) * k);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * k);
    const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * k);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  function dessiner() {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (secousse > 0) ctx.translate((Math.random() - 0.5) * 14 * secousse, (Math.random() - 0.5) * 14 * secousse);
    ctx.scale(S, S);
    ctx.translate(0, OY);

    // cycle jour / nuit (tous les 1 200 m)
    const c = (dist % 1200) / 1200;
    const nuit = c < 0.55 ? 0 : c < 0.65 ? (c - 0.55) / 0.1 : c < 0.92 ? 1 : 1 - (c - 0.92) / 0.08;
    const ciel = ctx.createLinearGradient(0, -OY, 0, SOL);
    ciel.addColorStop(0, melange('#4a7dff', '#0d0a35', nuit));
    ciel.addColorStop(0.7, melange('#ffc58a', '#3a2a8a', nuit));
    ciel.addColorStop(1, melange('#ffdca8', '#6b3f8f', nuit));
    ctx.fillStyle = ciel; ctx.fillRect(0, -OY - 2, LW, LH + OY + 4);

    // étoiles
    if (nuit > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + nuit * 0.85 + ')';
      for (let i = 0; i < 60; i++) {
        const sx = (i * 137.5 + dist * 0.3) % (LW + 20), sy = -OY + (i * 71.3) % (200 + OY);
        ctx.fillRect(LW - sx, sy, 1.6, 1.6);
      }
    }
    // soleil / lune
    const ax = LW * 0.75, ay = 80 - OY * 0.5 + nuit * 10;
    ctx.globalAlpha = 1 - nuit;
    ctx.fillStyle = '#fff0b8'; ctx.beginPath(); ctx.arc(ax, ay + nuit * 160, 36, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = nuit;
    ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(LW * 0.25, 70 - OY * 0.5, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = melange('#4a7dff', '#0d0a35', nuit); ctx.beginPath(); ctx.arc(LW * 0.25 + 9, 64 - OY * 0.5, 19, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    // nuages
    ctx.fillStyle = 'rgba(255,255,255,' + (0.75 - nuit * 0.6) + ')';
    for (let i = 0; i < 5; i++) {
      const nx = LW + 120 - ((i * 260 + dist * 4 * (1 + i % 2)) % (LW + 260));
      const ny = -OY * 0.8 + 50 + ((i * 97) % Math.max(60, OY * 0.8 + 110));
      ctx.beginPath(); ctx.ellipse(nx, ny, 46, 13, 0, 0, Math.PI * 2); ctx.ellipse(nx + 22, ny - 9, 24, 13, 0, 0, Math.PI * 2); ctx.ellipse(nx - 18, ny - 5, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    }

    // kasbah lointaine
    const kx = LW - ((dist * 2) % (LW + 400));
    ctx.fillStyle = melange('#d99a6c', '#2c1f63', nuit);
    [[0, 70, 60], [55, 95, 40], [90, 60, 70], [155, 82, 34]].forEach(b => {
      const bx = kx + b[0], h = b[1];
      ctx.fillRect(bx, SOL - 60 - h, b[2], h + 60);
      for (let k = 0; k < b[2]; k += 12) ctx.fillRect(bx + k, SOL - 60 - h - 8, 7, 8);
    });

    // dunes en parallaxe
    couche(0.15, 200, melange('#f0b77a', '#3b2a78', nuit), 50, 0.006);
    couche(0.35, 250, melange('#e8a466', '#4a3290', nuit), 34, 0.011);

    // palmiers
    for (let i = 0; i < 3; i++) {
      const px = ((i * 520 - dist * 30 * 0.55) % (LW + 300) + LW + 300) % (LW + 300) - 100;
      palmier(px, SOL - 4, melange('#2a6b52', '#1a2050', nuit));
    }

    // sol
    ctx.fillStyle = melange('#f2c38c', '#59408f', nuit); ctx.fillRect(0, SOL, LW, LH - SOL + 10);
    ctx.fillStyle = melange('#d99c63', '#3f2c7a', nuit);
    for (let i = 0; i < 30; i++) {
      const gx = ((i * 97 - dist * 30) % LW + LW) % LW;
      ctx.fillRect(gx, SOL + 14 + (i * 37) % 60, 10 + (i % 3) * 4, 3);
    }
    ctx.fillStyle = melange('#ffd8a6', '#7a5cc0', nuit); ctx.fillRect(0, SOL, LW, 3);

    // drapeau du record
    if (record > 50) {
      const rx = j.x + (record - dist) * 30;
      if (rx > -20 && rx < LW + 20) {
        ctx.fillStyle = '#fff6e6'; ctx.fillRect(rx, SOL - 90, 3, 90);
        ctx.fillStyle = '#e2603a'; ctx.beginPath(); ctx.moveTo(rx + 3, SOL - 90); ctx.lineTo(rx + 40, SOL - 80); ctx.lineTo(rx + 3, SOL - 70); ctx.fill();
        ctx.fillStyle = '#fff6e6'; ctx.font = '800 12px "Baloo 2", sans-serif'; ctx.fillText('RECORD', rx + 6, SOL - 96);
      }
    }

    // dattes
    dattes.forEach(d => {
      ctx.save(); ctx.translate(d.x, d.y + Math.sin(tps * 6 + d.x * 0.05) * 3); ctx.rotate(0.5);
      ctx.fillStyle = '#7a3b12'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,220,160,.6)'; ctx.beginPath(); ctx.ellipse(-2, -4, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // obstacles
    obstacles.forEach(o => {
      if (o.type === 'cactus') cactus(o);
      else if (o.type === 'rocher') rocher(o, nuit);
      else if (o.type === 'jarre') jarre(o);
      else vautour(o);
    });

    // particules
    particules.forEach(p => { ctx.globalAlpha = 1 - p.t / p.v; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 2.5, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;

    if (!mort || secousse > 0.25) fennec();

    ctx.restore();
  }

  function couche(vit, base, coul, amp, freq) {
    ctx.fillStyle = coul;
    ctx.beginPath(); ctx.moveTo(0, LH);
    const dec = dist * 30 * vit;
    for (let x = 0; x <= LW + 10; x += 10) {
      const y = base + 60 + Math.sin((x + dec) * freq) * amp + Math.sin((x + dec) * freq * 2.3 + 1) * amp * 0.35;
      ctx.lineTo(x, Math.min(SOL, y));
    }
    ctx.lineTo(LW, LH); ctx.fill();
  }

  function palmier(x, y, coul) {
    ctx.strokeStyle = coul; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 10, y - 60, x + 4, y - 110); ctx.stroke();
    ctx.fillStyle = coul;
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.55;
      ctx.beginPath(); ctx.moveTo(x + 4, y - 110);
      ctx.quadraticCurveTo(x + 4 + Math.cos(a) * 40, y - 110 + Math.sin(a) * 40 - 12, x + 4 + Math.cos(a) * 62, y - 110 + Math.sin(a) * 30 + 18);
      ctx.quadraticCurveTo(x + 4 + Math.cos(a) * 30, y - 110 + Math.sin(a) * 18, x + 4, y - 106);
      ctx.fill();
    }
  }

  function cactus(o) {
    const cx = o.x + o.w / 2;
    ctx.fillStyle = '#2f9e6e';
    arrondi(o.x + 4, o.y, o.w - 8, o.h + 2, 10);
    if (o.h > 44) {
      arrondi(o.x - 8, o.y + o.h * 0.35, 12, 8, 4); arrondi(o.x - 8, o.y + o.h * 0.15, 8, o.h * 0.28, 4);
      arrondi(o.x + o.w - 4, o.y + o.h * 0.5, 12, 8, 4); arrondi(o.x + o.w, o.y + o.h * 0.3, 8, o.h * 0.27, 4);
    }
    ctx.fillStyle = '#5fd39b'; ctx.fillRect(cx - 2, o.y + 6, 3, o.h - 10);
    ctx.fillStyle = '#ff6f9c'; ctx.beginPath(); ctx.arc(cx, o.y + 2, 5, 0, Math.PI * 2); ctx.fill();
  }
  function rocher(o, nuit) {
    ctx.fillStyle = melange('#a8775a', '#4b3a80', nuit);
    ctx.beginPath(); ctx.moveTo(o.x, o.y + o.h); ctx.quadraticCurveTo(o.x + 4, o.y + 4, o.x + o.w * 0.4, o.y);
    ctx.quadraticCurveTo(o.x + o.w, o.y + 2, o.x + o.w, o.y + o.h); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.ellipse(o.x + o.w * 0.38, o.y + 8, 9, 4, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  function jarre(o) {
    ctx.fillStyle = '#c4532d';
    ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h * 0.6, o.w / 2, o.h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(o.x + o.w * 0.3, o.y, o.w * 0.4, o.h * 0.3);
    ctx.fillStyle = '#ffb820'; ctx.fillRect(o.x + 3, o.y + o.h * 0.55, o.w - 6, 4);
    ctx.fillStyle = '#22c29a'; ctx.fillRect(o.x + 5, o.y + o.h * 0.68, o.w - 10, 3);
  }
  function vautour(o) {
    const b = Math.sin(o.t) * 10;
    ctx.fillStyle = '#3b2a5c';
    ctx.beginPath(); ctx.ellipse(o.x + 23, o.y + 12, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(o.x + 14, o.y + 10); ctx.lineTo(o.x + 26, o.y - 6 + b); ctx.lineTo(o.x + 32, o.y + 10); ctx.fill();
    ctx.fillStyle = '#ffb4a0'; ctx.beginPath(); ctx.arc(o.x + 6, o.y + 9, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb820'; ctx.beginPath(); ctx.moveTo(o.x + 2, o.y + 8); ctx.lineTo(o.x - 6, o.y + 11); ctx.lineTo(o.x + 2, o.y + 12); ctx.fill();
  }
  function arrondi(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.fill();
  }

  function fennec() {
    const x = j.x, y = j.y;
    const course = j.auSol ? Math.sin(j.anim) : 0.6;
    ctx.save(); ctx.translate(x, y);
    if (!j.auSol) ctx.rotate(Math.max(-0.35, Math.min(0.35, j.vy / 1600)));
    // ombre
    ctx.fillStyle = 'rgba(60,30,10,.18)'; ctx.beginPath(); ctx.ellipse(0, SOL - y + 2, 22, 4, 0, 0, Math.PI * 2); ctx.fill();
    // queue
    ctx.fillStyle = '#f2b26b';
    ctx.beginPath(); ctx.moveTo(-18, -18); ctx.quadraticCurveTo(-42, -26 + course * 4, -40, -8); ctx.quadraticCurveTo(-30, -6, -16, -12); ctx.fill();
    ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(-39, -12 + course * 2, 5, 0, Math.PI * 2); ctx.fill();
    // pattes
    ctx.strokeStyle = '#d8914a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -8); ctx.lineTo(-12 + course * 7, 0);
    ctx.moveTo(10, -8); ctx.lineTo(12 - course * 7, 0);
    ctx.stroke();
    // corps
    ctx.fillStyle = '#f6c58a'; ctx.beginPath(); ctx.ellipse(0, -18, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff1dc'; ctx.beginPath(); ctx.ellipse(4, -13, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
    // tête
    ctx.fillStyle = '#f6c58a'; ctx.beginPath(); ctx.arc(20, -30, 11, 0, Math.PI * 2); ctx.fill();
    // grandes oreilles
    ctx.beginPath(); ctx.moveTo(13, -36); ctx.lineTo(8, -62); ctx.lineTo(21, -40); ctx.fill();
    ctx.beginPath(); ctx.moveTo(22, -39); ctx.lineTo(32, -63); ctx.lineTo(30, -34); ctx.fill();
    ctx.fillStyle = '#ffb0a0';
    ctx.beginPath(); ctx.moveTo(13.5, -39); ctx.lineTo(10.5, -55); ctx.lineTo(18, -41); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -40); ctx.lineTo(30.5, -56); ctx.lineTo(29, -38); ctx.fill();
    // museau, œil, nez
    ctx.fillStyle = '#fff1dc'; ctx.beginPath(); ctx.ellipse(28, -26, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1800'; ctx.beginPath(); ctx.arc(34, -27, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(23, -32, 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(23.8, -32.8, 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ---------- Coque ---------- */
  const coque = new A.Coque({
    id: 'dune', libelleScore: 'Mètres', vignette: VIGNETTE,
    regles: [
      'Touche l\'écran (ou Espace) pour <b>sauter</b>. Garde le doigt appuyé pour sauter plus haut.',
      'Tu peux faire un <b>double saut</b> en l\'air.',
      'Chaque <b>datte</b> ramassée rapporte 10 m de bonus.',
      'Le drapeau rouge marque ton record : dépasse-le !'
    ],
    demarrer() { reinit(); mort = false; enCours = true; enPause = false; dernier = 0; requestAnimationFrame(boucle); },
    pause() { enPause = true; },
    reprendre() { enPause = false; dernier = 0; }
  });
  dessiner();
}
