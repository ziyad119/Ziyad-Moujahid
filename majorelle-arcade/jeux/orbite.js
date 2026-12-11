/* Majorelle Arcade — Orbite (adresse à une touche) */
{
  const A = window.Arcade;
  const cv = document.getElementById('cv');
  let W = 0, H = 0, cx = 0, cy = 0, R1 = 80, R2 = 130, pret = false;
  const ctx = A.preparerCanvas(cv, (w, h) => {
    W = w; H = h; cx = w / 2; cy = h / 2 + 10;
    const m = Math.min(w, h - 40);
    R2 = m * 0.4; R1 = m * 0.26;
    if (pret && !enCours) dessiner(0);
  });

  const VIGNETTE = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#6f66ff" stroke-width="2" stroke-dasharray="4 5"/><circle cx="50" cy="50" r="26" fill="none" stroke="#6f66ff" stroke-width="2" stroke-dasharray="4 5"/><circle cx="50" cy="50" r="14" fill="#4a3ef0"/><rect x="42" y="42" width="16" height="16" fill="#ffb820" transform="rotate(45 50 50)"/><circle cx="84" cy="34" r="7" fill="#fff6e6"/><path d="M84 34L64 18" stroke="#ffd36e" stroke-width="5" stroke-linecap="round" opacity=".6"/><path d="M30 80l4-8 8 2-4 8z" fill="#e2603a"/></svg>';

  let enCours = false, enPause = false, mort = false;
  let angle, anneau, rayonActuel, objets, prochainSpawn, score, etoilesPrises, meteoresPasses, trainee, eclats, tps, secousse, dernier = 0, fond = [];

  function reinit() {
    angle = -Math.PI / 2; anneau = 1; rayonActuel = R2; objets = []; prochainSpawn = angle + 1.6;
    score = 0; etoilesPrises = 0; meteoresPasses = 0; trainee = []; eclats = []; tps = 0; secousse = 0;
  }
  function etoilesFond() {
    fond = [];
    for (let i = 0; i < 120; i++) fond.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.3, p: Math.random() * 6 });
  }
  etoilesFond(); reinit();

  function vitesse() { return Math.min(3.5, 1.55 + score * 0.028); }
  function rayon(i) { return i ? R2 : R1; }

  function basculer() {
    if (!enCours || enPause || mort) return;
    anneau = 1 - anneau; A.son('tourne'); A.vibrer(6);
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); basculer(); });
  window.addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') && !e.repeat) { e.preventDefault(); basculer(); } });

  function generer() {
    while (prochainSpawn < angle + 4.2) {
      const a = prochainSpawn;
      const r = Math.random();
      const ring = Math.random() < 0.5 ? 0 : 1;
      // jamais un météore sur les deux anneaux au même endroit
      const bloque = objets.some(o => o.type === 'meteore' && o.ring !== ring && Math.abs(o.a - a) < 0.5);
      if (r < 0.66 && !bloque) {
        objets.push({ type: 'meteore', a, ring, rot: Math.random() * 6, forme: Array.from({ length: 7 }, () => 0.75 + Math.random() * 0.35) });
        if (Math.random() < 0.35) objets.push({ type: 'etoile', a: a + 0.22, ring: 1 - ring });
      } else {
        objets.push({ type: 'etoile', a, ring });
      }
      const ecart = Math.max(0.42, 0.95 - score * 0.008) + Math.random() * 0.35;
      prochainSpawn += ecart;
    }
  }

  function boucle(t) {
    if (!enCours) return;
    const dt = dernier ? Math.min(0.033, (t - dernier) / 1000) : 0;
    dernier = t;
    if (!enPause) maj(dt);
    dessiner(t);
    requestAnimationFrame(boucle);
  }

  function maj(dt) {
    tps += dt;
    if (!mort) {
      angle += vitesse() * dt;
      const cible = rayon(anneau);
      rayonActuel += (cible - rayonActuel) * Math.min(1, dt * 18);
      generer();
      const px = cx + Math.cos(angle) * rayonActuel, py = cy + Math.sin(angle) * rayonActuel;
      trainee.push({ x: px, y: py, t: 0 });
      for (let i = objets.length - 1; i >= 0; i--) {
        const o = objets[i];
        const d = o.a - angle;
        const ox = cx + Math.cos(o.a) * rayon(o.ring), oy = cy + Math.sin(o.a) * rayon(o.ring);
        const dist = Math.hypot(ox - px, oy - py);
        if (o.type === 'meteore' && dist < 19) { exploser(px, py); return; }
        if (o.type === 'etoile' && dist < 24) {
          objets.splice(i, 1); score += 3; etoilesPrises++; A.son('piece');
          for (let k = 0; k < 8; k++) eclats.push({ x: ox, y: oy, vx: (Math.random() - 0.5) * 240, vy: (Math.random() - 0.5) * 240, t: 0, c: '#ffd36e' });
          continue;
        }
        if (d < -0.35) { objets.splice(i, 1); if (o.type === 'meteore') { score++; meteoresPasses++; } }
      }
      coque.score(score);
    }
    trainee.forEach(p => p.t += dt); trainee = trainee.filter(p => p.t < 0.35);
    eclats.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; }); eclats = eclats.filter(p => p.t < 0.8);
    objets.forEach(o => { if (o.type === 'meteore') o.rot += dt; });
    secousse = Math.max(0, secousse - dt);
  }

  function exploser(x, y) {
    mort = true; secousse = 0.45; A.son('boum'); A.vibrer([70, 40, 90]);
    for (let k = 0; k < 26; k++) eclats.push({ x, y, vx: (Math.random() - 0.5) * 420, vy: (Math.random() - 0.5) * 420, t: 0, c: k % 2 ? '#ff8a5c' : '#fff6e6' });
    setTimeout(() => {
      enCours = false;
      coque.fin({ score, xp: 8 + score * 0.5, titre: score >= 60 ? 'Pilote d\'élite !' : score >= 25 ? 'Belle trajectoire !' : 'Collision !',
        details: [meteoresPasses + ' météores évités', etoilesPrises + ' étoile' + (etoilesPrises > 1 ? 's' : '')] });
    }, 850);
  }

  function dessiner(t) {
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (secousse > 0) ctx.translate((Math.random() - 0.5) * 18 * secousse, (Math.random() - 0.5) * 18 * secousse);
    // nébuleuse et étoiles
    const neb = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
    neb.addColorStop(0, 'rgba(111,102,255,.22)'); neb.addColorStop(0.5, 'rgba(255,111,156,.07)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
    fond.forEach(s => { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 900 + s.p); ctx.fillStyle = '#fff'; ctx.fillRect(s.x * W, s.y * H, s.r, s.r); });
    ctx.globalAlpha = 1;

    // anneaux
    [R1, R2].forEach((r, i) => {
      ctx.strokeStyle = anneau === i && enCours ? 'rgba(255,184,32,.45)' : 'rgba(150,140,255,.28)';
      ctx.lineWidth = 2; ctx.setLineDash([6, 9]); ctx.lineDashOffset = -t / 60;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.setLineDash([]);

    // planète au motif de zellige
    const rp = R1 * 0.5;
    const gp = ctx.createRadialGradient(cx - rp * 0.4, cy - rp * 0.4, rp * 0.1, cx, cy, rp);
    gp.addColorStop(0, '#7d73ff'); gp.addColorStop(1, '#2b2392');
    ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(cx, cy, rp, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t / 4000);
    ctx.fillStyle = '#ffb820'; const e = rp * 0.5;
    ctx.fillRect(-e, -e, e * 2, e * 2); ctx.rotate(Math.PI / 4); ctx.fillRect(-e, -e, e * 2, e * 2);
    ctx.fillStyle = '#22c29a'; const e2 = rp * 0.28;
    ctx.fillRect(-e2, -e2, e2 * 2, e2 * 2); ctx.rotate(Math.PI / 4); ctx.fillRect(-e2, -e2, e2 * 2, e2 * 2);
    ctx.restore();
    ctx.fillStyle = '#fff6e6'; ctx.font = '800 ' + Math.round(rp * 0.55) + 'px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (enCours || mort) ctx.fillText(score, cx, cy + 2);
    ctx.textBaseline = 'alphabetic';

    // objets
    objets.forEach(o => {
      const ahead = o.a - angle;
      const alpha = ahead > 3.6 ? Math.max(0, (4.2 - ahead) / 0.6) : 1;
      const x = cx + Math.cos(o.a) * rayon(o.ring), y = cy + Math.sin(o.a) * rayon(o.ring);
      ctx.globalAlpha = alpha;
      if (o.type === 'meteore') {
        const g = ctx.createRadialGradient(x, y, 2, x, y, 26);
        g.addColorStop(0, 'rgba(255,110,60,.45)'); g.addColorStop(1, 'rgba(255,110,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b8573a'; ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = 2;
        ctx.beginPath();
        o.forme.forEach((k, i) => { const a = o.rot + i / o.forme.length * Math.PI * 2; const px = x + Math.cos(a) * 12 * k, py = y + Math.sin(a) * 13 * k; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7a3524'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 3.5, 0, Math.PI * 2); ctx.fill();
      } else {
        etoile(x, y, 11 + Math.sin(t / 200 + o.a * 5) * 1.5, t / 800 + o.a);
      }
    });
    ctx.globalAlpha = 1;

    // comète
    trainee.forEach(p => { const k = 1 - p.t / 0.35; ctx.globalAlpha = k * 0.7; ctx.fillStyle = '#ffd36e'; ctx.beginPath(); ctx.arc(p.x, p.y, 9 * k, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1;
    if (!mort) {
      const px = cx + Math.cos(angle) * rayonActuel, py = cy + Math.sin(angle) * rayonActuel;
      const g = ctx.createRadialGradient(px, py, 0, px, py, 22);
      g.addColorStop(0, 'rgba(255,246,230,.9)'); g.addColorStop(1, 'rgba(255,184,32,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
    }
    eclats.forEach(p => { ctx.globalAlpha = 1 - p.t / 0.8; ctx.fillStyle = p.c; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
    ctx.globalAlpha = 1;

    if (enCours && tps < 2.2) {
      ctx.fillStyle = 'rgba(255,246,230,' + Math.min(1, 2.2 - tps) + ')'; ctx.font = '800 18px "Baloo 2", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Touche l\'écran pour changer d\'anneau', W / 2, H - 24);
    }
    ctx.restore();
  }

  function etoile(x, y, r, rot) {
    ctx.fillStyle = '#ffd36e';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
  }

  const coque = new A.Coque({
    id: 'orbite', libelleScore: 'Points', vignette: VIGNETTE,
    regles: [
      'Ta comète tourne toute seule autour de la planète.',
      'Touche l\'écran (ou Espace) pour <b>sauter d\'un anneau à l\'autre</b>.',
      'Évite les <b>météores</b> (+1 point chacun) et attrape les <b>étoiles</b> (+3).',
      'Plus tu marques, plus ça va vite !'
    ],
    demarrer() { reinit(); mort = false; enCours = true; enPause = false; dernier = 0; requestAnimationFrame(boucle); },
    pause() { enPause = true; },
    reprendre() { enPause = false; dernier = 0; }
  });
  pret = true;
  dessiner(0);
  window.__orbite = () => ({ angle, anneau, objets: objets.map(o => ({ type: o.type, a: o.a, ring: o.ring })), mort });
}
