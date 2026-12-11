/* =========================================================
   Majorelle Arcade — cœur commun
   Profil, records, niveaux, badges, sons, coque des jeux.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Catalogue des jeux ---------- */
  var JEUX = [
    { id: 'dune', nom: 'Dune Dash', fichier: 'jeux/dune.html', couleur: '#ffb820', unite: 'm',
      accroche: 'Cours avec le fennec à travers le désert, saute les cactus et ramasse les dattes.', genre: 'Course infinie' },
    { id: 'zellige', nom: 'Zellige', fichier: 'jeux/zellige.html', couleur: '#22c29a', unite: 'niv.',
      accroche: 'Tourne les carreaux pour relier tout le motif. Un nouveau défi chaque jour.', genre: 'Casse-tête' },
    { id: 'lanternes', nom: 'Lanternes', fichier: 'jeux/lanternes.html', couleur: '#e2603a', unite: 'pts',
      accroche: 'Touche les lanternes allumées avant qu\'elles s\'éteignent. Attention aux pétards !', genre: 'Réflexes' },
    { id: 'orbite', nom: 'Orbite', fichier: 'jeux/orbite.html', couleur: '#6f66ff', unite: 'pts',
      accroche: 'Une touche pour changer d\'anneau. Évite les météores, attrape les étoiles.', genre: 'Adresse' },
    { id: 'souk', nom: 'Mémoire du souk', fichier: 'jeux/souk.html', couleur: '#ff6f9c', unite: 'pts',
      accroche: 'Retrouve les paires d\'objets du souk en un minimum de coups.', genre: 'Mémoire' }
  ];

  /* ---------- Profil (localStorage, tolérant aux erreurs) ---------- */
  var CLE = 'majorelle-profil-v1';
  var defaut = function () {
    return { pseudo: '', xp: 0, parties: 0, records: {}, joues: {}, badges: [], defi: { jour: '', serie: 0, dernier: '' }, son: true, stats: {} };
  };
  function charger() {
    try {
      var p = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (p && typeof p === 'object') { var d = defaut(); for (var k in d) if (!(k in p)) p[k] = d[k]; return p; }
    } catch (e) { /* stockage indisponible */ }
    return defaut();
  }
  var profil = charger();
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(profil)); } catch (e) { /* rien */ } }

  function niveau(xp) { return Math.floor(Math.sqrt((xp == null ? profil.xp : xp) / 60)) + 1; }
  function xpPourNiveau(n) { return (n - 1) * (n - 1) * 60; }

  function jourCle(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* ---------- Badges ---------- */
  var BADGES = [
    { id: 'premiere', nom: 'Bienvenue au souk', desc: 'Jouer ta première partie.', test: function (p) { return p.parties >= 1; } },
    { id: 'habitue', nom: 'Habitué', desc: 'Jouer 10 parties.', test: function (p) { return p.parties >= 10; } },
    { id: 'pilier', nom: 'Pilier de l\'arcade', desc: 'Jouer 50 parties.', test: function (p) { return p.parties >= 50; } },
    { id: 'voyageur', nom: 'Grand voyageur', desc: 'Essayer les 5 jeux.', test: function (p) { return JEUX.every(function (j) { return p.joues[j.id]; }); } },
    { id: 'fennec', nom: 'Fennec rapide', desc: 'Courir 500 m dans Dune Dash.', test: function (p) { return (p.records.dune || 0) >= 500; } },
    { id: 'roidunes', nom: 'Roi des dunes', desc: 'Courir 2 000 m dans Dune Dash.', test: function (p) { return (p.records.dune || 0) >= 2000; } },
    { id: 'artisan', nom: 'Maître artisan', desc: 'Atteindre le niveau 10 de Zellige.', test: function (p) { return (p.records.zellige || 0) >= 10; } },
    { id: 'allumeur', nom: 'Allumeur de lanternes', desc: 'Faire 1 500 points aux Lanternes.', test: function (p) { return (p.records.lanternes || 0) >= 1500; } },
    { id: 'satellite', nom: 'Satellite', desc: 'Faire 60 points dans Orbite.', test: function (p) { return (p.records.orbite || 0) >= 60; } },
    { id: 'memoire', nom: 'Mémoire d\'éléphant', desc: 'Faire 1500 points à la Mémoire du souk.', test: function (p) { return (p.records.souk || 0) >= 1500; } },
    { id: 'fidele', nom: 'Fidèle au rendez-vous', desc: 'Réussir le défi du jour 3 jours de suite.', test: function (p) { return (p.defi.serie || 0) >= 3; } },
    { id: 'maitre', nom: 'Maître de l\'arcade', desc: 'Atteindre le niveau 8.', test: function (p) { return niveau(p.xp) >= 8; } }
  ];
  function verifierBadges() {
    var nouveaux = [];
    BADGES.forEach(function (b) {
      if (profil.badges.indexOf(b.id) < 0 && b.test(profil)) { profil.badges.push(b.id); nouveaux.push(b); }
    });
    return nouveaux;
  }

  /* ---------- Icônes ---------- */
  var IC = {
    retour: '<path d="M15 18l-6-6 6-6"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    jouer: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    sonOn: '<path d="M4 10v4h4l5 4V6L8 10z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
    sonOff: '<path d="M4 10v4h4l5 4V6L8 10z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/>',
    trophee: '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 13v4M8 20h8M9 17h6"/>',
    etoile: '<path d="M12 2l2.8 6.6 7.2.6-5.5 4.7 1.7 7.1L12 17.3 5.8 21l1.7-7.1L2 9.2l7.2-.6z" fill="currentColor" stroke="none"/>',
    recommencer: '<path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4"/>',
    maison: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    calendrier: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    flamme: '<path d="M12 3c3 4 6 6.5 6 11a6 6 0 01-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z" fill="currentColor" stroke="none"/>'
  };
  function icone(nom, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[nom] + '</svg>'; }

  // Étoile de zellige à 8 branches (logo)
  function logoSVG(taille) {
    return '<svg viewBox="0 0 100 100" width="' + (taille || 34) + '" height="' + (taille || 34) + '" aria-hidden="true">' +
      '<g transform="translate(50 50)">' +
      '<rect x="-34" y="-34" width="68" height="68" rx="6" fill="#4a3ef0"/>' +
      '<rect x="-34" y="-34" width="68" height="68" rx="6" fill="#ffb820" transform="rotate(45)"/>' +
      '<rect x="-22" y="-22" width="44" height="44" rx="4" fill="#120e3d"/>' +
      '<rect x="-22" y="-22" width="44" height="44" rx="4" fill="#22c29a" transform="rotate(45)"/>' +
      '<circle r="10" fill="#fff6e6"/></g></svg>';
  }

  /* ---------- Sons synthétisés (aucun fichier) ---------- */
  var actx = null;
  function audio() {
    if (!profil.son) return null;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { return null; }
    return actx;
  }
  function note(freq, duree, type, vol, glisse, delai) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (delai || 0);
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glisse) o.frequency.exponentialRampToValueAtTime(glisse, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + duree + 0.02);
  }
  var SONS = {
    clic: function () { note(660, 0.06, 'triangle', 0.08); },
    saut: function () { note(380, 0.16, 'square', 0.06, 760); },
    piece: function () { note(988, 0.07, 'square', 0.06); note(1319, 0.12, 'square', 0.06, null, 0.06); },
    tourne: function () { note(520, 0.05, 'triangle', 0.07, 600); },
    bon: function () { note(784, 0.09, 'triangle', 0.1); note(1046, 0.14, 'triangle', 0.1, null, 0.08); },
    mauvais: function () { note(220, 0.18, 'sawtooth', 0.06, 150); },
    perdu: function () { note(392, 0.18, 'triangle', 0.12); note(311, 0.18, 'triangle', 0.12, null, 0.16); note(233, 0.35, 'triangle', 0.12, 180, 0.32); },
    gagne: function () { [523, 659, 784, 1046].forEach(function (f, i) { note(f, 0.16, 'triangle', 0.11, null, i * 0.09); }); },
    boum: function () { note(120, 0.3, 'sawtooth', 0.12, 40); }
  };
  function son(nom) { try { if (SONS[nom]) SONS[nom](); } catch (e) { /* rien */ } }
  function vibrer(ms) { try { if (profil.son && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* rien */ } }

  /* ---------- Toast ---------- */
  var toastEl;
  function toast(html, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = html;
    toastEl.classList.add('visible');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('visible'); }, ms || 2800);
  }

  function echapper(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Hasard reproductible (défis du jour, niveaux) ---------- */
  function hasard(graine) {
    var s = 0;
    String(graine).split('').forEach(function (c) { s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0; });
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* =========================================================
     Coque commune des jeux
     ========================================================= */
  function Coque(o) {
    var jeu = JEUX.filter(function (j) { return j.id === o.id; })[0];
    var self = this;
    this.jeu = jeu; this.enCours = false; this.enPause = false;
    document.title = jeu.nom + ' · Majorelle Arcade';

    var barre = document.querySelector('.barre-jeu');
    barre.innerHTML =
      '<a class="btn-rond" href="../index.html" aria-label="Retour à l\'arcade">' + icone('retour') + '</a>' +
      '<h1>' + jeu.nom + '</h1>' +
      '<div class="hud">' +
      '<div class="hud-bloc"><small>' + (o.libelleScore || 'Score') + '</small><b id="hud-score">0</b></div>' +
      '<div class="hud-bloc"><small>Record</small><b id="hud-record">' + (profil.records[jeu.id] || 0) + '</b></div>' +
      '</div>' +
      '<button class="btn-rond" id="btn-son" aria-label="Couper ou activer le son">' + icone(profil.son ? 'sonOn' : 'sonOff') + '</button>' +
      (o.sansPause ? '' : '<button class="btn-rond" id="btn-pause" aria-label="Pause">' + icone('pause') + '</button>');

    this.scoreEl = document.getElementById('hud-score');
    document.getElementById('btn-son').addEventListener('click', function () {
      profil.son = !profil.son; sauver();
      this.innerHTML = icone(profil.son ? 'sonOn' : 'sonOff');
      if (profil.son) son('clic');
    });
    var bp = document.getElementById('btn-pause');
    if (bp) bp.addEventListener('click', function () { if (self.enCours && !self.enPause) self.pause(); });

    var scene = document.querySelector('.scene');
    this.ecran = document.createElement('div');
    this.ecran.className = 'ecran';
    this.ecran.setAttribute('role', 'dialog');
    this.ecran.setAttribute('aria-modal', 'true');
    scene.appendChild(this.ecran);
    this.o = o;

    document.addEventListener('visibilitychange', function () { if (document.hidden && self.enCours && !self.enPause && !o.sansPause) self.pause(); });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'p') { if (self.enCours && !self.enPause && !o.sansPause) self.pause(); else if (self.enPause) self.reprendre(); }
    });
    this.debut();
  }

  Coque.prototype.montrer = function (html) {
    this.ecran.innerHTML = '<div class="ecran-boite">' + html + '</div>';
    this.ecran.classList.add('ouvert');
    var b = this.ecran.querySelector('.bouton-safran');
    if (b) setTimeout(function () { b.focus({ preventScroll: true }); }, 50);
  };
  Coque.prototype.cacher = function () { this.ecran.classList.remove('ouvert'); };

  Coque.prototype.debut = function () {
    var self = this, o = this.o;
    this.montrer(
      '<div style="width:86px;height:86px;margin:0 auto 8px">' + (o.vignette || logoSVG(86)) + '</div>' +
      '<span class="surtitre">' + this.jeu.genre + '</span><h2>' + this.jeu.nom + '</h2>' +
      '<ul class="regles">' + o.regles.map(function (r) { return '<li>' + r + '</li>'; }).join('') + '</ul>' +
      (typeof o.choixDebut === 'function' ? o.choixDebut() : (o.choixDebut || '')) +
      '<div class="actions"><button class="bouton bouton-safran" data-action="jouer">' + icone('jouer') + ' ' + (typeof o.libelleJouer === 'function' ? o.libelleJouer() : (o.libelleJouer || 'Jouer')) + '</button></div>'
    );
    this.ecran.querySelectorAll('[data-action="jouer"]').forEach(function (b) {
      b.addEventListener('click', function () { self.lancer(b.getAttribute('data-option')); });
    });
    if (o.apresDebut) o.apresDebut(this.ecran);
  };

  Coque.prototype.lancer = function (option) {
    audio(); son('clic');
    this.cacher(); this.enCours = true; this.enPause = false;
    this.score(0);
    if (!profil.joues[this.jeu.id]) { profil.joues[this.jeu.id] = true; sauver(); }
    this.o.demarrer(option);
  };

  Coque.prototype.score = function (v) { this.scoreEl.textContent = v; };

  Coque.prototype.pause = function () {
    var self = this;
    this.enPause = true;
    if (this.o.pause) this.o.pause();
    this.montrer('<h2>Pause</h2><p class="intro" style="margin:0 auto">Respire un coup, le souk t\'attend.</p>' +
      '<div class="actions"><button class="bouton bouton-safran" data-a="rep">' + icone('jouer') + ' Reprendre</button>' +
      '<button class="bouton bouton-clair" data-a="rec">' + icone('recommencer') + ' Recommencer</button>' +
      '<a class="bouton bouton-clair" href="../index.html">' + icone('maison') + ' Arcade</a></div>');
    this.ecran.querySelector('[data-a="rep"]').addEventListener('click', function () { self.reprendre(); });
    this.ecran.querySelector('[data-a="rec"]').addEventListener('click', function () { self.enCours = false; self.enPause = false; self.lancer(); });
  };
  Coque.prototype.reprendre = function () {
    this.cacher(); this.enPause = false; son('clic');
    if (this.o.reprendre) this.o.reprendre();
  };

  /* Fin de partie : r = { score, xp, titre, texte, details, boutonSuite } */
  Coque.prototype.fin = function (r) {
    var self = this, id = this.jeu.id;
    this.enCours = false;
    var ancien = profil.records[id] || 0;
    var record = r.score > ancien;
    if (record) profil.records[id] = r.score;
    var nivAvant = niveau();
    profil.parties++;
    profil.xp += Math.max(0, Math.round(r.xp || 0));
    var st = profil.stats[id] || (profil.stats[id] = { parties: 0, total: 0 });
    st.parties++; st.total += r.score;
    if (r.defi) this.defiReussi();
    var badges = verifierBadges();
    var nivApres = niveau();
    sauver();
    document.getElementById('hud-record').textContent = profil.records[id] || 0;

    son(record && r.score > 0 ? 'gagne' : (r.gagne ? 'gagne' : 'perdu'));
    this.montrer(
      '<span class="surtitre">' + (r.titre || 'Partie terminée') + '</span>' +
      (record && ancien > 0 && !r.sansRecord ? '<span class="record-badge">Nouveau record !</span>' : '') +
      '<div class="gros-score">' + (r.affiche != null ? r.affiche : r.score + '<span style="font-size:.4em;color:var(--doux)"> ' + this.jeu.unite + '</span>') + '</div>' +
      (r.texte ? '<p style="color:var(--doux);margin:0">' + r.texte + '</p>' : '') +
      '<div class="gains"><span class="pastille">' + icone('trophee') + ' Record : ' + (profil.records[id] || 0) + '</span>' +
      '<span class="pastille" style="color:var(--safran)">+' + Math.round(r.xp || 0) + ' XP</span>' +
      (r.details || []).map(function (d) { return '<span class="pastille">' + d + '</span>'; }).join('') + '</div>' +
      (nivApres > nivAvant ? '<div class="badge-gagne">' + icone('etoile') + '<div><b>Niveau ' + nivApres + ' atteint !</b><br><small>Continue comme ça.</small></div></div>' : '') +
      badges.map(function (b) { return '<div class="badge-gagne">' + icone('trophee') + '<div><b>Badge : ' + b.nom + '</b><br><small>' + b.desc + '</small></div></div>'; }).join('') +
      '<div class="actions">' +
      (r.boutonSuite ? '<button class="bouton bouton-safran" data-a="suite">' + r.boutonSuite + '</button>' : '<button class="bouton bouton-safran" data-a="rejouer">' + icone('recommencer') + ' Rejouer</button>') +
      '<a class="bouton bouton-clair" href="../index.html">' + icone('maison') + ' Arcade</a></div>'
    );
    var br = this.ecran.querySelector('[data-a="rejouer"]');
    if (br) br.addEventListener('click', function () { self.lancer(); });
    var bs = this.ecran.querySelector('[data-a="suite"]');
    if (bs) bs.addEventListener('click', function () { self.lancer('suite'); });
  };

  Coque.prototype.defiReussi = function () {
    var auj = jourCle();
    if (profil.defi.jour === auj) return false;
    var hier = jourCle(new Date(Date.now() - 86400000));
    profil.defi.serie = profil.defi.jour === hier ? (profil.defi.serie || 0) + 1 : 1;
    profil.defi.jour = auj;
    profil.xp += 50;
    return true;
  };

  /* ---------- Outils pour les canvas ---------- */
  function preparerCanvas(cv, cb) {
    var ctx = cv.getContext('2d');
    function redim() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = cv.clientWidth, h = cv.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cb) cb(w, h);
    }
    redim();
    window.addEventListener('resize', redim);
    return ctx;
  }

  window.Arcade = {
    JEUX: JEUX, BADGES: BADGES, profil: profil, sauver: sauver, niveau: niveau, xpPourNiveau: xpPourNiveau,
    jourCle: jourCle, icone: icone, logoSVG: logoSVG, son: son, vibrer: vibrer, toast: toast, echapper: echapper,
    hasard: hasard, Coque: Coque, preparerCanvas: preparerCanvas, audio: audio
  };
})();
