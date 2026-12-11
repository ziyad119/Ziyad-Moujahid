/* Majorelle Arcade — Mémoire du souk */
{
  const A = window.Arcade;
  const plateau = document.getElementById('plateau');

  // Objets du souk dessinés en SVG (viewBox 64×64)
  const OBJETS = {
    theiere: '<path d="M18 30h28l-2 18a6 6 0 0 1-6 5H26a6 6 0 0 1-6-5z" fill="#c9cdd6" stroke="#6b7280" stroke-width="2"/><path d="M46 34c6-2 10-6 12-12" stroke="#6b7280" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 34c-5 0-8 4-7 9 1 4 5 5 8 4" stroke="#6b7280" stroke-width="3" fill="none"/><path d="M22 30c0-8 4-12 10-12s10 4 10 12" fill="#e5e7eb" stroke="#6b7280" stroke-width="2"/><circle cx="32" cy="15" r="3" fill="#ffb820"/><path d="M24 40h16" stroke="#ffb820" stroke-width="2.5"/>',
    lanterne: '<path d="M32 6v6" stroke="#8a5a1a" stroke-width="3"/><path d="M24 12h16l-3 6H27z" fill="#c8862a"/><path d="M22 18h20l4 18-6 12H24l-6-12z" fill="#ffb820" stroke="#8a5a1a" stroke-width="2"/><path d="M32 18v30M22 27h20M20 36h24" stroke="#8a5a1a" stroke-width="1.6"/><circle cx="32" cy="33" r="5" fill="#fff3c4"/><path d="M26 48h12l-2 6h-8z" fill="#c8862a"/>',
    babouche: '<path d="M6 42c0-6 6-10 14-12 8-2 14-8 22-8 10 0 16 6 16 13 0 6-4 9-10 9H12c-4 0-6-1-6-2z" fill="#ffd23f" stroke="#b7791f" stroke-width="2"/><path d="M42 22c-6 6-14 10-22 10" stroke="#b7791f" stroke-width="2" fill="none"/><path d="M8 44h48" stroke="#b7791f" stroke-width="3"/><circle cx="44" cy="31" r="2" fill="#e2603a"/><circle cx="50" cy="34" r="2" fill="#e2603a"/>',
    tajine: '<ellipse cx="32" cy="48" rx="26" ry="6" fill="#b4532a"/><path d="M10 46h44" stroke="#7c2d12" stroke-width="2"/><path d="M14 46c4-14 10-28 18-34 8 6 14 20 18 34z" fill="#e2603a" stroke="#7c2d12" stroke-width="2"/><circle cx="32" cy="11" r="4" fill="#ffb820" stroke="#7c2d12" stroke-width="1.5"/><path d="M20 38h24M24 28h16" stroke="#ffb820" stroke-width="2.5"/>',
    chameau: '<path d="M10 44l2-10c2-4 4-6 8-6 2-8 6-10 10-10 3 0 5 3 6 6 2-4 4-6 8-6 4 0 5 4 6 8l2 6c2-2 3-6 4-10" fill="none" stroke="#a0662b" stroke-width="2"/><path d="M14 30c2-10 8-12 12-12 4 0 6 4 8 6 2-4 6-6 10-6 4 0 6 4 6 10l-2 6H16z" fill="#d69a52"/><path d="M50 30c2-6 4-12 8-14l2 4-4 2-2 10z" fill="#d69a52"/><path d="M18 34v18M24 34v18M40 34v18M46 34v18" stroke="#a0662b" stroke-width="3.5" stroke-linecap="round"/><circle cx="57" cy="18" r="1.2" fill="#3b2410"/>',
    palmier: '<path d="M32 58c0-12 1-24 0-34" stroke="#8a5a1a" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M32 24c-6-8-16-8-22-4 8 0 14 2 22 4zM32 24c6-8 16-8 22-4-8 0-14 2-22 4zM32 24c-2-8-8-14-16-14 6 4 10 8 16 14zM32 24c2-8 8-14 16-14-6 4-10 8-16 14zM32 24c-8 0-14 6-16 12 6-4 10-8 16-12zM32 24c8 0 14 6 16 12-6-4-10-8-16-12z" fill="#22c29a"/><circle cx="29" cy="27" r="2.4" fill="#8a4a1a"/><circle cx="35" cy="27" r="2.4" fill="#8a4a1a"/>',
    cle: '<circle cx="20" cy="22" r="11" fill="none" stroke="#c8862a" stroke-width="5"/><circle cx="20" cy="22" r="4" fill="#ffb820"/><path d="M27 30l22 22M42 45l5-5M47 50l5-5" stroke="#c8862a" stroke-width="5" stroke-linecap="round"/>',
    darbouka: '<ellipse cx="32" cy="12" rx="14" ry="4" fill="#fff6e6" stroke="#7c2d12" stroke-width="2"/><path d="M18 12c0 10 8 14 8 22s-6 10-6 18h24c0-8-6-10-6-18s8-12 8-22" fill="#4a3ef0" stroke="#2b2392" stroke-width="2"/><path d="M22 18h20M26 34h12M22 46h20" stroke="#ffb820" stroke-width="2.5"/><path d="M28 24l4 4 4-4" stroke="#22c29a" stroke-width="2" fill="none"/>',
    orange: '<circle cx="32" cy="36" r="20" fill="#ff8c1a"/><circle cx="25" cy="30" r="4" fill="#ffb35c" opacity=".7"/><path d="M32 16c0-4 2-6 4-8" stroke="#3f6212" stroke-width="2.5" fill="none"/><path d="M34 14c6-6 14-6 16-2-6 4-12 4-16 2z" fill="#22c29a"/>',
    menthe: '<path d="M32 58V20" stroke="#15803d" stroke-width="3"/><path d="M32 22c-10-2-16-10-14-16 8 0 14 8 14 16zM32 22c10-2 16-10 14-16-8 0-14 8-14 16z" fill="#22c29a"/><path d="M32 38c-12-2-18-10-16-18 10 0 16 8 16 18zM32 38c12-2 18-10 16-18-10 0-16 8-16 18z" fill="#34d399"/><path d="M32 52c-10-2-16-8-14-14 8 0 14 6 14 14zM32 52c10-2 16-8 14-14-8 0-14 6-14 14z" fill="#22c29a"/>',
    tapis: '<rect x="10" y="12" width="44" height="40" rx="3" fill="#e2603a"/><rect x="15" y="17" width="34" height="30" fill="none" stroke="#ffb820" stroke-width="2"/><path d="M32 22l8 10-8 10-8-10z" fill="#4a3ef0" stroke="#fff6e6" stroke-width="1.5"/><path d="M10 14H6M10 22H6M10 30H6M10 38H6M10 46H6M54 14h4M54 22h4M54 30h4M54 38h4M54 46h4" stroke="#fff6e6" stroke-width="2"/>',
    zellige: '<rect x="14" y="14" width="36" height="36" fill="#22c29a"/><rect x="14" y="14" width="36" height="36" fill="#4a3ef0" transform="rotate(45 32 32)"/><rect x="22" y="22" width="20" height="20" fill="#ffb820"/><rect x="22" y="22" width="20" height="20" fill="#ffb820" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="5" fill="#fff6e6"/>'
  };
  const NOMS = Object.keys(OBJETS);
  const svgObjet = k => '<svg viewBox="0 0 64 64" aria-hidden="true">' + OBJETS[k] + '</svg>';
  const DOS = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="14" y="14" width="36" height="36" fill="none" stroke="#ffb820" stroke-width="3"/><rect x="14" y="14" width="36" height="36" fill="none" stroke="#ffb820" stroke-width="3" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="6" fill="#22c29a"/></svg>';

  const NIVEAUX = {
    facile: { nom: 'Facile', paires: 6, mult: 1, limite: 60 },
    moyen: { nom: 'Moyen', paires: 8, mult: 1.25, limite: 90 },
    difficile: { nom: 'Difficile', paires: 10, mult: 1.5, limite: 130 }
  };
  let diff = localStorage.getItem('majorelle-souk-diff') || 'moyen';
  if (!NIVEAUX[diff]) diff = 'moyen';

  let cartes = [], retournees = [], bloque = false, coups = 0, trouvees = 0, serie = 0, points = 0, debut = 0, tempsPause = 0, pauseDebut = 0, fini = true;

  function disposer() {
    const n = cartes.length || NIVEAUX[diff].paires * 2;
    const W = plateau.clientWidth - 28, H = plateau.clientHeight - 28;
    let meilleur = null;
    for (let cols = 3; cols <= 6; cols++) {
      if (n % cols) continue;
      const rows = n / cols;
      const ecart = 10;
      const c = Math.min((W - ecart * (cols - 1)) / cols, (H - ecart * (rows - 1)) / rows, 130);
      if (!meilleur || c > meilleur.c) meilleur = { cols, c };
    }
    plateau.style.setProperty('--cols', meilleur.cols);
    plateau.style.setProperty('--carte', Math.floor(meilleur.c) + 'px');
  }
  window.addEventListener('resize', disposer);

  function nouvellePartie() {
    const niv = NIVEAUX[diff];
    const choix = melanger(NOMS.slice()).slice(0, niv.paires);
    const paquet = melanger(choix.concat(choix));
    cartes = paquet.map((k, i) => ({ k, i, etat: 'cache' }));
    retournees = []; bloque = false; coups = 0; trouvees = 0; serie = 0; points = 0; tempsPause = 0; fini = false;
    debut = performance.now();
    plateau.innerHTML = cartes.map(c =>
      '<button class="carte" data-i="' + c.i + '" aria-label="Carte cachée"><span class="carte-in"><span class="face dos">' + DOS + '</span><span class="face avant">' + svgObjet(c.k) + '</span></span></button>').join('');
    disposer();
    coque.score(0);
  }

  function melanger(t) {
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  }

  plateau.addEventListener('click', e => {
    const b = e.target.closest('.carte');
    if (!b || bloque || fini || coque.enPause) return;
    const c = cartes[+b.dataset.i];
    if (c.etat !== 'cache') return;
    c.etat = 'vue'; b.classList.add('vue'); b.setAttribute('aria-label', 'Carte : ' + c.k);
    A.son('tourne');
    retournees.push({ c, b });
    if (retournees.length < 2) return;
    coups++;
    const [x, y] = retournees;
    if (x.c.k === y.c.k) {
      serie++;
      const gain = Math.round((100 + 30 * (serie - 1)) * NIVEAUX[diff].mult);
      points += gain; trouvees++;
      [x, y].forEach(r => { r.c.etat = 'trouvee'; r.b.classList.remove('vue'); r.b.classList.add('trouvee'); });
      retournees = [];
      A.son('bon'); A.vibrer(15);
      if (serie > 1) A.toast('Série ×' + serie + ' : +' + gain);
      coque.score(points);
      if (trouvees === cartes.length / 2) terminer();
    } else {
      serie = 0; points = Math.max(0, points - 10); coque.score(points);
      bloque = true; A.son('mauvais');
      [x, y].forEach(r => r.b.classList.add('rate'));
      setTimeout(() => {
        [x, y].forEach(r => { r.c.etat = 'cache'; r.b.classList.remove('vue', 'rate'); r.b.setAttribute('aria-label', 'Carte cachée'); });
        retournees = []; bloque = false;
      }, 750);
    }
  });

  function terminer() {
    fini = true;
    const niv = NIVEAUX[diff];
    const sec = Math.round((performance.now() - debut - tempsPause) / 1000);
    const bonusTemps = Math.max(0, niv.limite - sec) * 5;
    const parfait = coups === niv.paires;
    const total = points + bonusTemps + (parfait ? 300 : 0);
    setTimeout(() => coque.fin({
      score: total, xp: 10 + total / 40, gagne: true,
      titre: parfait ? 'Mémoire parfaite !' : coups <= niv.paires * 1.6 ? 'Mémoire d\'éléphant !' : 'Toutes les paires !',
      texte: niv.nom + ' · ' + niv.paires + ' paires',
      details: [coups + ' coups', sec + ' s', '+' + bonusTemps + ' bonus temps'].concat(parfait ? ['+300 sans faute'] : [])
    }), 650);
  }

  const VIGNETTE = '<svg viewBox="0 0 100 100"><g transform="rotate(-10 30 50)"><rect x="10" y="22" width="40" height="54" rx="8" fill="#4a3ef0" stroke="#ffb820" stroke-width="2"/></g><g transform="rotate(8 70 50)"><rect x="50" y="22" width="40" height="54" rx="8" fill="#fff6e6" stroke="#f1d9a8" stroke-width="2"/><svg x="54" y="32" width="32" height="32" viewBox="0 0 64 64">' + OBJETS.theiere + '</svg></g></svg>';

  function boutonsDiff() {
    return '<div class="choix-diff" role="group" aria-label="Difficulté">' + Object.keys(NIVEAUX).map(k =>
      '<button type="button" data-diff="' + k + '" aria-pressed="' + (k === diff) + '"><b>' + NIVEAUX[k].nom + '</b><small>' + NIVEAUX[k].paires + ' paires</small></button>').join('') + '</div>';
  }

  const coque = new A.Coque({
    id: 'souk', libelleScore: 'Points', vignette: VIGNETTE,
    regles: [
      'Touche deux cartes pour les retourner.',
      'Même objet ? La paire reste ouverte. Sinon, elles se referment.',
      'Enchaîne les paires pour une <b>série</b> et des points en plus.',
      'Finis vite et en peu de coups : <b>bonus temps</b> et <b>+300 sans faute</b>.'
    ],
    choixDebut: boutonsDiff,
    apresDebut(ecran) {
      ecran.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
        diff = b.dataset.diff; localStorage.setItem('majorelle-souk-diff', diff); A.son('clic');
        ecran.querySelectorAll('[data-diff]').forEach(x => x.setAttribute('aria-pressed', x === b));
      }));
    },
    demarrer() { nouvellePartie(); },
    pause() { pauseDebut = performance.now(); },
    reprendre() { tempsPause += performance.now() - pauseDebut; }
  });

  // cartes de dos visibles derrière l'écran d'accueil
  cartes = Array.from({ length: NIVEAUX[diff].paires * 2 }, (_, i) => ({ k: NOMS[i % NOMS.length], i, etat: 'cache' }));
  plateau.innerHTML = cartes.map(c => '<span class="carte"><span class="carte-in"><span class="face dos">' + DOS + '</span></span></span>').join('');
  disposer();
  window.__souk = () => cartes.map(c => ({ k: c.k, etat: c.etat }));
}
