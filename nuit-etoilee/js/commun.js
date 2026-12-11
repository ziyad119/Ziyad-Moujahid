/* =========================================================
   Nuit Étoilée — éléments communs à toutes les pages
   (en-tête, pied de page, ciel animé, apparitions, lieu)
   ========================================================= */
(function () {
  'use strict';

  var PAGES = [
    ['index.html', 'Accueil', 'accueil'],
    ['carte.html', 'Ciel ce soir', 'carte'],
    ['constellations.html', 'Constellations', 'constellations'],
    ['systeme-solaire.html', 'Système solaire', 'systeme'],
    ['lune.html', 'La Lune', 'lune'],
    ['quiz.html', 'Quiz', 'quiz']
  ];

  var page = document.body.getAttribute('data-page') || '';

  /* ---------- En-tête ---------- */
  var entete = document.querySelector('header.entete');
  if (entete) {
    var liens = PAGES.map(function (p) {
      return '<a href="' + p[0] + '"' + (p[2] === page ? ' aria-current="page"' : '') + '>' + p[1] + '</a>';
    }).join('');
    entete.innerHTML =
      '<div class="entete-int">' +
      '<a class="logo" href="index.html"><span class="logo-astre" aria-hidden="true"></span>Nuit Étoilée</a>' +
      '<button class="burger" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="nav-principale">☰</button>' +
      '<nav class="nav" id="nav-principale" aria-label="Navigation principale">' + liens + '</nav>' +
      '</div>';
    var burger = entete.querySelector('.burger');
    var nav = entete.querySelector('.nav');
    burger.addEventListener('click', function () {
      var ouvert = nav.classList.toggle('ouvert');
      burger.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      burger.textContent = ouvert ? '✕' : '☰';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('ouvert')) burger.click();
    });
  }

  /* ---------- Pied de page ---------- */
  var pied = document.querySelector('footer.pied');
  if (pied) {
    pied.innerHTML =
      '<div class="conteneur">' +
      '<div><strong style="font-family:var(--titre);color:var(--texte)">Nuit Étoilée</strong><br>' +
      'Un guide du ciel, calculé en direct dans ton navigateur.</div>' +
      '<nav aria-label="Pied de page">' + PAGES.map(function (p) { return '<a href="' + p[0] + '">' + p[1] + '</a>'; }).join('') + '</nav>' +
      '</div>';
  }

  /* ---------- Ciel animé en arrière-plan ---------- */
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.getElementById('fond-etoiles');
  if (cv) {
    var ctx = cv.getContext('2d');
    var etoiles = [], filantes = [], W = 0, H = 0, dpr = 1;
    var redim = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(W * H / 4200);
      etoiles = [];
      for (var i = 0; i < n; i++) {
        var r = Math.random();
        etoiles.push({
          x: Math.random() * W, y: Math.random() * H,
          r: r < 0.92 ? Math.random() * 0.9 + 0.2 : Math.random() * 1.3 + 0.9,
          a: Math.random() * 0.6 + 0.3, v: Math.random() * 2 + 0.5, p: Math.random() * 6.28,
          t: r < 0.08 ? '#bcd4ff' : r < 0.14 ? '#ffe2b8' : '#ffffff'
        });
      }
      if (reduit) dessiner(0);
    };
    var dessiner = function (t) {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < etoiles.length; i++) {
        var s = etoiles[i];
        ctx.globalAlpha = reduit ? s.a : s.a * (0.65 + 0.35 * Math.sin(t / 1000 * s.v + s.p));
        ctx.fillStyle = s.t;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reduit) {
        if (Math.random() < 0.004 && filantes.length < 2) {
          filantes.push({ x: Math.random() * W * 0.8 + W * 0.2, y: Math.random() * H * 0.4, vx: -(Math.random() * 6 + 7), vy: Math.random() * 3 + 2.5, vie: 1 });
        }
        for (var j = filantes.length - 1; j >= 0; j--) {
          var f = filantes[j];
          var g = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 10, f.y - f.vy * 10);
          g.addColorStop(0, 'rgba(255,255,255,' + f.vie + ')');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 10, f.y - f.vy * 10); ctx.stroke();
          f.x += f.vx; f.y += f.vy; f.vie -= 0.012;
          if (f.vie <= 0) filantes.splice(j, 1);
        }
      }
    };
    redim();
    window.addEventListener('resize', redim);
    if (!reduit) {
      var boucle = function (t) {
        if (!document.hidden) dessiner(t);
        requestAnimationFrame(boucle);
      };
      requestAnimationFrame(boucle);
    }
  }

  /* ---------- Apparition au défilement ---------- */
  var aApparaitre = document.querySelectorAll('.apparait');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    aApparaitre.forEach(function (el) { obs.observe(el); });
  } else {
    aApparaitre.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ---------- Outils partagés ---------- */
  var VILLES = [
    ['Casablanca', 33.57, -7.59], ['Rabat', 34.02, -6.83], ['Marrakech', 31.63, -8.01],
    ['Fès', 34.03, -5.00], ['Tanger', 35.76, -5.83], ['Agadir', 30.43, -9.60],
    ['Paris', 48.86, 2.35], ['Lyon', 45.76, 4.84], ['Marseille', 43.30, 5.37],
    ['Bruxelles', 50.85, 4.35], ['Genève', 46.20, 6.14], ['Montréal', 45.50, -73.57],
    ['Alger', 36.75, 3.06], ['Tunis', 36.81, 10.18], ['Dakar', 14.69, -17.44],
    ['Abidjan', 5.36, -4.01], ['Dubaï', 25.20, 55.27], ['La Réunion', -21.12, 55.53]
  ];

  function lieuEnregistre() {
    try {
      var l = JSON.parse(localStorage.getItem('ne-lieu') || 'null');
      if (l && typeof l.lat === 'number' && typeof l.lon === 'number') return l;
    } catch (e) { /* rien */ }
    return { nom: 'Casablanca', lat: 33.57, lon: -7.59 };
  }
  function enregistrerLieu(l) {
    try { localStorage.setItem('ne-lieu', JSON.stringify(l)); } catch (e) { /* rien */ }
  }

  function heure(d) {
    return d ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—';
  }
  function dateLongue(d) {
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function dateCourte(d) {
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  }

  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('visible');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('visible'); }, 2600);
  }

  // Dessine une Lune (phase réaliste) dans un canvas
  function dessinerLune(canvas, elongation, opts) {
    opts = opts || {};
    var c = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var taille = opts.taille || canvas.clientWidth || 120;
    canvas.width = taille * dpr; canvas.height = taille * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = taille / 2 - (opts.marge == null ? 4 : opts.marge), cx = taille / 2, cy = taille / 2;
    c.clearRect(0, 0, taille, taille);

    if (opts.halo !== false) {
      var illum = (1 - Math.cos(elongation * Math.PI / 180)) / 2;
      var halo = c.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25);
      halo.addColorStop(0, 'rgba(255,240,200,' + (0.25 * illum) + ')');
      halo.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = halo; c.fillRect(0, 0, taille, taille);
    }

    // face sombre, avec une faible « lumière cendrée »
    c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2);
    var gs = c.createRadialGradient(cx - R * 0.2, cy - R * 0.2, R * 0.2, cx, cy, R);
    gs.addColorStop(0, '#23273b'); gs.addColorStop(1, '#141626');
    c.fillStyle = gs; c.fill();
    c.strokeStyle = 'rgba(200,205,235,0.10)'; c.lineWidth = 1; c.stroke();

    // face éclairée
    var e = ((elongation % 360) + 360) % 360;
    var croissante = e < 180;
    var k = Math.cos(e * Math.PI / 180); // 1 nouvelle, -1 pleine
    var signe = opts.sud ? -1 : 1;
    var droite = croissante ? signe : -signe;
    var chemin = new Path2D();
    // demi-disque éclairé (à droite si croissante, vu de l'hémisphère nord)
    chemin.arc(cx, cy, R, -Math.PI / 2, Math.PI / 2, droite < 0);
    // terminateur : ellipse de demi-largeur R*|k|
    chemin.ellipse(cx, cy, Math.max(0.01, R * Math.abs(k)), R, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (droite > 0));
    chemin.closePath();
    var g = c.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.7, '#e9e1cc'); g.addColorStop(1, '#bdb39a');
    c.fillStyle = g; c.fill(chemin);

    // mers lunaires (taches sombres approximatives), seulement sur la partie éclairée
    if (R > 14) {
      c.save(); c.clip(chemin);
      var mers = [[-0.25, -0.35, 0.22], [0.12, -0.25, 0.18], [0.28, 0.05, 0.16], [-0.35, 0.1, 0.2], [-0.05, 0.25, 0.12], [0.3, -0.4, 0.1], [-0.1, -0.05, 0.1]];
      c.fillStyle = 'rgba(110,100,85,0.22)';
      mers.forEach(function (m) { c.beginPath(); c.arc(cx + m[0] * R, cy + m[1] * R, m[2] * R, 0, Math.PI * 2); c.fill(); });
      c.restore();
    }
  }

  window.NE = {
    VILLES: VILLES, lieuEnregistre: lieuEnregistre, enregistrerLieu: enregistrerLieu,
    heure: heure, dateLongue: dateLongue, dateCourte: dateCourte, toast: toast, dessinerLune: dessinerLune
  };
})();

/* Hors connexion : enregistre le service worker quand le site est servi en https/localhost */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* pas grave */ }); });
}
