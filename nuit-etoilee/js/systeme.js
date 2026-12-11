/* Nuit Étoilée — système solaire */
(function () {
  'use strict';
  var A = window.Astro, NE = window.NE;

  var P = [
    { id: 'mercure', nom: 'Mercure', c1: '#d8cbbb', c2: '#7b6f63', taille: 3.2, periode: 87.969, g: 0.38,
      diam: '4 879 km', dist: '57,9 millions de km', annee: '88 jours', jour: '59 jours', lunes: '0', temp: '−180 à 430 °C',
      texte: "La plus petite planète et la plus rapide : elle file à 47 km par seconde. Sans atmosphère pour garder la chaleur, elle passe d'un four le jour à un congélateur la nuit." },
    { id: 'venus', nom: 'Vénus', c1: '#fff1c9', c2: '#c69a4e', taille: 5, periode: 224.701, g: 0.91,
      diam: '12 104 km', dist: '108 millions de km', annee: '225 jours', jour: '243 jours (à l\'envers)', lunes: '0', temp: '465 °C',
      texte: "Presque la jumelle de la Terre par la taille, mais un enfer : pression 90 fois plus forte, nuages d'acide sulfurique, et elle tourne à l'envers, le Soleil s'y lève à l'ouest." },
    { id: 'terre', nom: 'Terre', c1: '#7fc6ff', c2: '#1e5aa8', taille: 5.2, periode: 365.256, g: 1,
      diam: '12 742 km', dist: '149,6 millions de km', annee: '365,25 jours', jour: '23 h 56 min', lunes: '1', temp: '15 °C en moyenne',
      texte: "La seule planète connue où il y a de la vie et de l'eau liquide en surface. Vue de loin, la sonde Voyager l'a photographiée comme un « point bleu pâle »." },
    { id: 'mars', nom: 'Mars', c1: '#ffab7d', c2: '#a63d1f', taille: 4, periode: 686.98, g: 0.38,
      diam: '6 779 km', dist: '228 millions de km', annee: '687 jours', jour: '24 h 37 min', lunes: '2 (Phobos et Déimos)', temp: '−63 °C en moyenne',
      texte: "Une planète désert qui a eu des rivières et des lacs il y a des milliards d'années. Plusieurs robots y roulent aujourd'hui, comme Perseverance, qui cherche des traces de vie ancienne." },
    { id: 'jupiter', nom: 'Jupiter', c1: '#f7dfba', c2: '#b0794a', taille: 11, periode: 4332.59, g: 2.53,
      diam: '139 820 km', dist: '778 millions de km', annee: '11,9 ans', jour: '9 h 56 min', lunes: 'environ 95', temp: '−110 °C',
      texte: "Une boule de gaz géante. Sa Grande Tache rouge est une tempête plus large que la Terre qui souffle depuis plus de 350 ans. Sa lune Europe cache un océan sous la glace." },
    { id: 'saturne', nom: 'Saturne', c1: '#f5e2b0', c2: '#b8975a', taille: 9.5, periode: 10759.22, g: 1.07, anneaux: true,
      diam: '116 460 km', dist: '1,43 milliard de km', annee: '29,5 ans', jour: '10 h 33 min', lunes: 'plus de 270', temp: '−140 °C',
      texte: "Ses anneaux sont faits de milliards de blocs de glace, de la taille d'un grain de sable à celle d'une maison, mais ils ne sont épais que de quelques dizaines de mètres." },
    { id: 'uranus', nom: 'Uranus', c1: '#c8f2f6', c2: '#5fb3c2', taille: 7, periode: 30688.5, g: 0.89,
      diam: '50 724 km', dist: '2,87 milliards de km', annee: '84 ans', jour: '17 h 14 min', lunes: '28', temp: '−195 °C',
      texte: "Elle roule couchée sur le côté, sans doute après une collision géante. Chaque pôle connaît 42 ans de jour suivis de 42 ans de nuit." },
    { id: 'neptune', nom: 'Neptune', c1: '#8fb0ff', c2: '#2c47b8', taille: 6.8, periode: 60182, g: 1.14,
      diam: '49 244 km', dist: '4,5 milliards de km', annee: '165 ans', jour: '16 h 06 min', lunes: '16', temp: '−200 °C',
      texte: "La planète des vents les plus violents du système solaire : plus de 2 000 km/h. Elle a été trouvée en 1846 par le calcul, grâce au Français Urbain Le Verrier." }
  ];

  /* ---------- Planétaire ---------- */
  var cv = document.getElementById('orrery'), ctx = cv.getContext('2d');
  var etat = { jd: A.julianDate(new Date()), vitesse: 0, vue: 'tout', selection: null };
  var cibles = [], orbites = {};
  var aujourdhui = A.julianDate(new Date());

  function rayonEcran(r, R) {
    if (etat.vue === 'proche') return r / 1.7 * R;
    return Math.pow(r / 31, 0.5) * R; // distances compressées
  }

  function calculerOrbites() {
    P.forEach(function (p) {
      var pts = [];
      for (var k = 0; k <= 180; k++) {
        var h = A.heliocentric(p.id, etat.jd + p.periode * k / 180);
        pts.push([h.x, h.y]);
      }
      orbites[p.id] = pts;
    });
  }

  function dessiner() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5), W = cv.clientWidth;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(W * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    var cx = W / 2, cy = W / 2, R = W / 2 - 18;
    var ech = Math.max(0.7, W / 640);
    cibles = [];

    function ecran(x, y) {
      var r = Math.hypot(x, y), rr = rayonEcran(r, R);
      // le point vernal (direction x) vers la droite, sens direct = antihoraire
      return [cx + (r ? x / r : 0) * rr, cy - (r ? y / r : 0) * rr];
    }

    // Soleil
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 30 * ech);
    g.addColorStop(0, '#fff7d6'); g.addColorStop(0.3, '#ffd36b'); g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 30 * ech, 0, Math.PI * 2); ctx.fill();

    // Ceinture d'astéroïdes (décor)
    if (etat.vue === 'tout') {
      ctx.fillStyle = 'rgba(200,190,170,0.35)';
      for (var i = 0; i < 260; i++) {
        var a = (i * 137.508) * Math.PI / 180 + etat.jd / 1500, d = 2.2 + ((i * 7919) % 100) / 100 * 1.1;
        var q = ecran(Math.cos(a) * d, Math.sin(a) * d);
        ctx.fillRect(q[0], q[1], 1, 1);
      }
    }

    P.forEach(function (p) {
      var maxR = etat.vue === 'proche' ? 1.8 : 99;
      var h = A.heliocentric(p.id, etat.jd);
      var r = Math.hypot(h.x, h.y);
      if (r > maxR) return;
      // orbite
      ctx.strokeStyle = etat.selection === p.id ? 'rgba(245,201,106,.7)' : 'rgba(150,165,230,.22)';
      ctx.lineWidth = etat.selection === p.id ? 1.6 : 1;
      ctx.beginPath();
      orbites[p.id].forEach(function (pt, k) { var s = ecran(pt[0], pt[1]); if (k) ctx.lineTo(s[0], s[1]); else ctx.moveTo(s[0], s[1]); });
      ctx.closePath(); ctx.stroke();
      // planète
      var s = ecran(h.x, h.y), t = p.taille * ech * (etat.vue === 'proche' ? 1.4 : 1);
      var gp = ctx.createRadialGradient(s[0] - t * 0.35, s[1] - t * 0.35, t * 0.1, s[0], s[1], t);
      gp.addColorStop(0, p.c1); gp.addColorStop(1, p.c2);
      if (p.anneaux) {
        ctx.strokeStyle = 'rgba(240,220,170,.75)'; ctx.lineWidth = 1.4 * ech;
        ctx.beginPath(); ctx.ellipse(s[0], s[1], t * 1.9, t * 0.65, -0.35, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(s[0], s[1], t, 0, Math.PI * 2); ctx.fill();
      if (p.id === 'terre') {
        var lu = A.moon(etat.jd), la = (lu.lon) * Math.PI / 180;
        ctx.fillStyle = '#ddd';
        ctx.beginPath(); ctx.arc(s[0] + Math.cos(la) * (t + 5), s[1] - Math.sin(la) * (t + 5), 1.6 * ech, 0, Math.PI * 2); ctx.fill();
      }
      ctx.font = '600 ' + Math.round(11 * Math.min(1.3, ech)) + 'px system-ui, sans-serif';
      ctx.fillStyle = etat.selection === p.id ? '#f5c96a' : 'rgba(225,230,255,.85)';
      ctx.textAlign = 'center';
      ctx.fillText(p.nom, s[0], s[1] - t - 6);
      cibles.push({ x: s[0], y: s[1], r: t + 14, p: p });
    });

    var d = A.dateFromJD(etat.jd);
    document.getElementById('date-voyage').textContent = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    var ecart = Math.round(etat.jd - aujourdhui);
    document.getElementById('date-ecart').textContent = ecart === 0 ? 'Aujourd\'hui' :
      Math.abs(ecart) < 730 ? (ecart > 0 ? 'Dans ' : 'Il y a ') + Math.abs(ecart) + ' jours' :
      (ecart > 0 ? 'Dans ' : 'Il y a ') + (Math.abs(ecart) / 365.25).toFixed(1).replace('.', ',') + ' ans';
  }

  var dernier = 0;
  function boucle(t) {
    if (etat.vitesse) {
      var dt = dernier ? Math.min(100, t - dernier) / 1000 : 0;
      etat.jd += etat.vitesse * dt;
      // limite de validité des éléments orbitaux : 1800-2050 (on autorise un peu au-delà)
      if (etat.jd > 2488070 + 36525) { etat.jd = 2488070 + 36525; changerVitesse(0); }
      if (etat.jd < 2378497) { etat.jd = 2378497; changerVitesse(0); }
      if (Math.abs(etat.jd - (orbites._jd || 0)) > 3000) { calculerOrbites(); orbites._jd = etat.jd; }
      dessiner();
    }
    dernier = t;
    requestAnimationFrame(boucle);
  }

  function changerVitesse(v) {
    etat.vitesse = v;
    document.querySelectorAll('#vitesses button').forEach(function (b) { b.classList.toggle('actif', +b.getAttribute('data-v') === v); });
  }
  document.querySelectorAll('#vitesses button').forEach(function (b) {
    b.addEventListener('click', function () { changerVitesse(+b.getAttribute('data-v')); });
  });
  document.querySelectorAll('#vues button').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('#vues button').forEach(function (x) { x.classList.remove('actif'); });
      b.classList.add('actif'); etat.vue = b.getAttribute('data-vue'); dessiner();
    });
  });
  var choix = document.getElementById('date-choix');
  choix.addEventListener('change', function () {
    if (!choix.value) return;
    var p = choix.value.split('-');
    var y = +p[0];
    if (y < 1800 || y > 2150) { NE.toast('Choisis une date entre 1800 et 2150.'); return; }
    etat.jd = A.julianDate(new Date(y, +p[1] - 1, +p[2], 12));
    calculerOrbites(); orbites._jd = etat.jd; dessiner();
  });
  document.getElementById('aujourdhui').addEventListener('click', function () {
    etat.jd = A.julianDate(new Date()); changerVitesse(0); calculerOrbites(); orbites._jd = etat.jd; dessiner();
  });
  cv.addEventListener('click', function (e) {
    var rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
    var best = null, bd = Infinity;
    cibles.forEach(function (c) { var d = Math.hypot(c.x - x, c.y - y); if (d < c.r && d < bd) { bd = d; best = c; } });
    if (best) montrerFiche(best.p.id);
  });
  window.addEventListener('resize', dessiner);

  /* ---------- Fiches ---------- */
  var fiches = document.getElementById('fiches');
  P.forEach(function (p) {
    var art = document.createElement('article');
    art.className = 'carte planete-carte apparait'; art.id = p.id;
    var anneau = p.anneaux ? '<div style="position:absolute;left:-28%;right:-28%;top:42%;height:16%;border:3px solid rgba(240,220,170,.7);border-radius:50%;transform:rotate(-18deg)"></div>' : '';
    art.innerHTML = '<div class="globe" style="background:radial-gradient(circle at 32% 30%,' + p.c1 + ',' + p.c2 + ' 75%,#0005 100%);box-shadow:0 0 30px ' + p.c2 + '55">' + anneau + '</div>' +
      '<div><h3>' + p.nom + '</h3><p class="legende" style="margin:0"></p>' +
      '<div class="caracs">' +
      '<div><span>Diamètre</span><b>' + p.diam + '</b></div>' +
      '<div><span>Distance au Soleil</span><b>' + p.dist + '</b></div>' +
      '<div><span>Une année dure</span><b>' + p.annee + '</b></div>' +
      '<div><span>Un jour dure</span><b>' + p.jour + '</b></div>' +
      '<div><span>Lunes</span><b>' + p.lunes + '</b></div>' +
      '<div><span>Température</span><b>' + p.temp + '</b></div>' +
      '</div>' + (p.id !== 'terre' ? '<a href="carte.html#' + p.id + '">🔭 Où la voir ce soir ?</a>' : '') + '</div>';
    art.querySelector('p').textContent = p.texte;
    fiches.appendChild(art);
  });

  function montrerFiche(id) {
    etat.selection = id; dessiner();
    var el = document.getElementById(id);
    document.querySelectorAll('.planete-carte').forEach(function (x) { x.classList.remove('surbrillance'); });
    el.classList.add('surbrillance', 'visible');
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- Calculateurs ---------- */
  var naissance = document.getElementById('naissance');
  try { naissance.value = localStorage.getItem('ne-naissance') || ''; } catch (e) { /* rien */ }
  function calculerAges() {
    var box = document.getElementById('ages');
    if (!naissance.value) { box.innerHTML = '<div style="grid-column:1/-1"><small>Entre ta date de naissance pour voir le résultat.</small></div>'; return; }
    try { localStorage.setItem('ne-naissance', naissance.value); } catch (e) { /* rien */ }
    var p = naissance.value.split('-'), nee = new Date(+p[0], +p[1] - 1, +p[2]);
    var jours = (new Date() - nee) / 86400000;
    if (jours < 0) { box.innerHTML = '<div style="grid-column:1/-1"><small>Tu viens du futur ? 😄</small></div>'; return; }
    box.innerHTML = '';
    P.forEach(function (pl) {
      var age = jours / pl.periode;
      var prochain = (Math.floor(age) + 1) * pl.periode - jours;
      var div = document.createElement('div');
      var ageTxt = age < 10 ? age.toFixed(1).replace('.', ',') : Math.floor(age).toLocaleString('fr-FR');
      div.innerHTML = '<small>' + pl.nom + '</small><b>' + ageTxt + ' an' + (age >= 2 ? 's' : '') + '</b><small>' +
        (pl.id === 'terre' ? 'ton âge normal' : 'prochain anniversaire : ' + (prochain < 400 ? 'dans ' + Math.ceil(prochain) + ' j' : NE.dateCourte(new Date(Date.now() + prochain * 86400000)) + ' ' + new Date(Date.now() + prochain * 86400000).getFullYear())) + '</small>';
      box.appendChild(div);
    });
  }
  naissance.addEventListener('change', calculerAges);
  calculerAges();

  var poids = document.getElementById('poids');
  function calculerPoids() {
    var kg = parseFloat(String(poids.value).replace(',', '.'));
    var box = document.getElementById('poids-res');
    box.innerHTML = '';
    if (!(kg > 0)) return;
    var liste = P.map(function (p) { return [p.nom, p.g]; });
    liste.splice(3, 0, ['Lune', 0.165]);
    liste.push(['Soleil', 27.9]);
    liste.forEach(function (x) {
      var div = document.createElement('div');
      div.innerHTML = '<small>' + x[0] + '</small><b>' + Math.round(kg * x[1]).toLocaleString('fr-FR') + ' kg</b><small>×' + String(x[1]).replace('.', ',') + '</small>';
      box.appendChild(div);
    });
  }
  poids.addEventListener('input', calculerPoids);
  calculerPoids();

  calculerOrbites(); orbites._jd = etat.jd;
  dessiner();
  requestAnimationFrame(boucle);
  if (location.hash) {
    var id = location.hash.slice(1);
    if (document.getElementById(id)) setTimeout(function () { montrerFiche(id); }, 300);
  }
})();
