/* Nuit Étoilée — page de la Lune */
(function () {
  'use strict';
  var A = window.Astro, NE = window.NE;
  var lieu = NE.lieuEnregistre();
  var sud = lieu.lat < 0;

  var PHRASES = {
    'Nouvelle lune': "La Lune passe entre la Terre et le Soleil : sa face éclairée nous tourne le dos. C'est la meilleure période pour observer les étoiles.",
    'Premier croissant': "Un fin croissant apparaît à l'ouest après le coucher du Soleil. Regarde bien : la partie sombre est souvent faiblement éclairée par la lumière de la Terre, c'est la « lumière cendrée ».",
    'Premier quartier': "La moitié du disque est éclairée. La Lune est haute au coucher du Soleil et se couche vers minuit.",
    'Lune gibbeuse croissante': "Plus de la moitié est éclairée et la Lune grossit chaque soir. Elle est visible une bonne partie de la nuit.",
    'Pleine lune': "Toute la face visible est éclairée. Elle se lève à l'est quand le Soleil se couche à l'ouest, et brille toute la nuit.",
    'Lune gibbeuse décroissante': "La Lune maigrit. Elle se lève après le coucher du Soleil et reste visible le matin.",
    'Dernier quartier': "L'autre moitié est éclairée. Elle se lève vers minuit et on la voit encore dans le ciel du matin.",
    'Dernier croissant': "Un fin croissant se lève peu avant le Soleil, à l'est. Il faut être matinal pour le voir !"
  };

  var choisie = null;

  /* ---------- Grande Lune ---------- */
  function majHeros(date) {
    var ph = A.moonPhase(date);
    NE.dessinerLune(document.getElementById('grande-lune'), ph.elongation, { taille: Math.min(320, window.innerWidth * 0.8), sud: sud });
    var auj = new Date(); var estAuj = date.toDateString() === auj.toDateString();
    document.getElementById('lune-date').textContent = estAuj ? 'Aujourd\'hui · ' + NE.dateLongue(date) : NE.dateLongue(date);
    document.getElementById('lune-nom').textContent = ph.name;
    document.getElementById('lune-phrase').textContent = PHRASES[ph.name];
    document.getElementById('retour-auj').hidden = estAuj;

    var minuit = new Date(date); minuit.setHours(0, 0, 0, 0);
    var rs = A.riseSet(function (jd) { return A.moon(jd); }, lieu.lat, lieu.lon, minuit, 0.125);
    var pp = A.nextPhase(date, 180), pn = A.nextPhase(date, 0);
    var infos = [
      ['Partie éclairée', Math.round(ph.illumination * 100) + ' %'],
      ['Âge de la Lune', ph.age.toFixed(1).replace('.', ',') + ' jours'],
      ['Distance', Math.round(ph.distance).toLocaleString('fr-FR') + ' km'],
      ['Lever · coucher (' + lieu.nom + ')', NE.heure(rs.rise) + ' · ' + NE.heure(rs.set)],
      ['Prochaine pleine lune', NE.dateCourte(pp) + ' à ' + NE.heure(pp)],
      ['Prochaine nouvelle lune', NE.dateCourte(pn) + ' à ' + NE.heure(pn)]
    ];
    var ul = document.getElementById('lune-infos'); ul.innerHTML = '';
    infos.forEach(function (i) {
      var li = document.createElement('li'); li.innerHTML = '<span></span><span></span>';
      li.children[0].textContent = i[0]; li.children[1].textContent = i[1]; ul.appendChild(li);
    });
  }
  document.getElementById('retour-auj').addEventListener('click', function () { choisie = null; majHeros(new Date()); dessinerCalendrier(); });

  /* ---------- Calendrier ---------- */
  var mois = new Date(); mois.setDate(1); mois.setHours(0, 0, 0, 0);
  function dessinerCalendrier() {
    var cal = document.getElementById('calendrier');
    cal.innerHTML = '';
    document.getElementById('mois-titre').textContent = mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].forEach(function (j) {
      var d = document.createElement('div'); d.className = 'jsem'; d.textContent = j; cal.appendChild(d);
    });
    var decal = (mois.getDay() + 6) % 7;
    for (var i = 0; i < decal; i++) cal.appendChild(document.createElement('div'));

    // grandes phases du mois
    var cles = {};
    var debut = new Date(mois.getTime() - 86400000);
    [[0, '🌑 NL'], [90, '🌓 PQ'], [180, '🌕 PL'], [270, '🌗 DQ']].forEach(function (p) {
      var t = A.nextPhase(debut, p[0]);
      for (var k = 0; k < 2; k++) {
        if (t.getMonth() === mois.getMonth() && t.getFullYear() === mois.getFullYear()) cles[t.getDate()] = p[1];
        t = A.nextPhase(new Date(t.getTime() + 86400000), p[0]);
      }
    });

    var nb = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
    var auj = new Date();
    for (var j = 1; j <= nb; j++) {
      var date = new Date(mois.getFullYear(), mois.getMonth(), j, 21, 0);
      var b = document.createElement('button');
      b.className = 'jour';
      if (date.toDateString() === auj.toDateString()) b.classList.add('aujourdhui');
      if (choisie && date.toDateString() === choisie.toDateString()) b.classList.add('choisi');
      if (cles[j]) b.classList.add('phase-cle');
      var ph = A.moonPhase(date);
      b.setAttribute('aria-label', j + ' : ' + ph.name + ', ' + Math.round(ph.illumination * 100) + ' %');
      var c = document.createElement('canvas');
      b.appendChild(c);
      var span = document.createElement('span'); span.textContent = j; b.appendChild(span);
      var sm = document.createElement('small'); sm.textContent = cles[j] ? cles[j].split(' ')[1] : ''; b.appendChild(sm);
      cal.appendChild(b);
      NE.dessinerLune(c, ph.elongation, { taille: 40, marge: 2, halo: false, sud: sud });
      (function (d) {
        b.addEventListener('click', function () {
          choisie = d; majHeros(d); dessinerCalendrier();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      })(date);
    }
  }
  document.getElementById('mois-prec').addEventListener('click', function () { mois.setMonth(mois.getMonth() - 1); dessinerCalendrier(); });
  document.getElementById('mois-suiv').addEventListener('click', function () { mois.setMonth(mois.getMonth() + 1); dessinerCalendrier(); });

  /* ---------- Pleines lunes ---------- */
  var SURNOMS = ['Lune du loup', 'Lune des neiges', 'Lune du ver', 'Lune rose', 'Lune des fleurs', 'Lune des fraises',
    'Lune du cerf', 'Lune de l\'esturgeon', 'Lune des moissons', 'Lune du chasseur', 'Lune du castor', 'Lune froide'];
  function pleinesLunes() {
    var box = document.getElementById('pleines');
    var t = new Date();
    for (var i = 0; i < 12; i++) {
      t = A.nextPhase(t, 180);
      var dist = A.moon(A.julianDate(t)).dist;
      var div = document.createElement('div');
      div.className = 'carte pleine';
      var c = document.createElement('canvas');
      div.appendChild(c);
      var txt = document.createElement('div');
      txt.innerHTML = '<b></b><span class="legende"></span>' + (dist < 361000 ? '<div class="super">★ Super-lune</div>' : dist > 404000 ? '<div class="legende" style="font-size:.8rem">Mini-lune (au plus loin)</div>' : '');
      txt.querySelector('b').textContent = t.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
      txt.querySelector('.legende').textContent = SURNOMS[t.getMonth()] + ' · ' + NE.heure(t) + ' · ' + Math.round(dist).toLocaleString('fr-FR') + ' km';
      div.appendChild(txt);
      box.appendChild(div);
      NE.dessinerLune(c, 180, { taille: 48, marge: 2, halo: dist < 361000 });
      t = new Date(t.getTime() + 2 * 86400000);
    }
  }

  /* ---------- Schéma des phases ---------- */
  var schema = document.getElementById('schema'), sc = schema.getContext('2d'), curseur = document.getElementById('angle');
  function dessinerSchema() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = schema.clientWidth || 400;
    schema.width = W * dpr; schema.height = W * dpr; sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc.clearRect(0, 0, W, W);
    var cx = W / 2, cy = W / 2, R = W * 0.33, ang = +curseur.value;
    // rayons du Soleil (venant de la droite)
    sc.strokeStyle = 'rgba(245,201,106,.25)'; sc.lineWidth = 1;
    for (var y = 30; y < W - 20; y += 34) {
      sc.beginPath(); sc.moveTo(W - 6, y); sc.lineTo(W - 40, y); sc.stroke();
      sc.beginPath(); sc.moveTo(W - 40, y); sc.lineTo(W - 34, y - 4); sc.moveTo(W - 40, y); sc.lineTo(W - 34, y + 4); sc.stroke();
    }
    sc.fillStyle = '#f5c96a'; sc.font = '600 12px system-ui'; sc.textAlign = 'right'; sc.fillText('☀ Soleil →', W - 8, 16);
    // orbite
    sc.setLineDash([4, 5]); sc.strokeStyle = 'rgba(160,170,255,.35)';
    sc.beginPath(); sc.arc(cx, cy, R, 0, Math.PI * 2); sc.stroke(); sc.setLineDash([]);
    // Terre
    var gt = sc.createRadialGradient(cx + 6, cy - 6, 2, cx, cy, 22);
    gt.addColorStop(0, '#8fd0ff'); gt.addColorStop(1, '#1b4f98');
    sc.fillStyle = gt; sc.beginPath(); sc.arc(cx, cy, 20, 0, Math.PI * 2); sc.fill();
    sc.fillStyle = 'rgba(0,0,0,.55)'; sc.beginPath(); sc.arc(cx, cy, 20, Math.PI / 2, Math.PI * 1.5); sc.fill();
    sc.fillStyle = '#cfe6ff'; sc.textAlign = 'center'; sc.font = '600 12px system-ui'; sc.fillText('Terre', cx, cy + 38);
    // Lune
    var a = -ang * Math.PI / 180; // sens antihoraire, 0 = côté Soleil
    var mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * R;
    sc.strokeStyle = 'rgba(255,255,255,.25)'; sc.beginPath(); sc.moveTo(cx, cy); sc.lineTo(mx, my); sc.stroke();
    sc.fillStyle = '#2a2d40'; sc.beginPath(); sc.arc(mx, my, 14, 0, Math.PI * 2); sc.fill();
    sc.fillStyle = '#f2ead6'; sc.beginPath(); sc.arc(mx, my, 14, -Math.PI / 2, Math.PI / 2); sc.fill();
    sc.fillStyle = '#e9ebf8'; sc.fillText('Lune', mx, my - 22);

    NE.dessinerLune(document.getElementById('vue'), ang, { taille: 90, marge: 4 });
    document.getElementById('vue-nom').textContent = A.phaseName(ang);
    var ill = Math.round((1 - Math.cos(ang * Math.PI / 180)) / 2 * 100);
    document.getElementById('vue-txt').textContent = 'Vue depuis la Terre · ' + ill + ' % éclairée';
  }
  curseur.addEventListener('input', dessinerSchema);
  window.addEventListener('resize', dessinerSchema);

  /* ---------- Premier croissant ---------- */
  function separation(a, b) {
    var r = Math.PI / 180;
    var c = Math.sin(a.dec * r) * Math.sin(b.dec * r) + Math.cos(a.dec * r) * Math.cos(b.dec * r) * Math.cos((a.ra - b.ra) * 15 * r);
    return Math.acos(Math.max(-1, Math.min(1, c))) / r;
  }
  function croissants() {
    document.getElementById('croissant-lieu').textContent = lieu.nom;
    var ul = document.getElementById('croissants');
    var t = new Date(Date.now() - 3 * 86400000);
    for (var n = 0; n < 6; n++) {
      var nl = A.nextPhase(t, 0);
      t = new Date(nl.getTime() + 86400000);
      var verdict = null;
      for (var k = 0; k < 3 && !verdict; k++) {
        var jour = new Date(nl.getTime() + k * 86400000); jour.setHours(0, 0, 0, 0);
        var sol = A.riseSet(function (jd) { return A.sun(jd); }, lieu.lat, lieu.lon, jour, -0.833);
        if (!sol.set) continue;
        var obs = new Date(sol.set.getTime() + 15 * 60000), jd = A.julianDate(obs);
        var age = (obs - nl) / 3600000;
        if (age < 0) continue;
        var lu = A.moon(jd), so = A.sun(jd);
        var alt = A.eqToHor(lu.ra, lu.dec, lieu.lat, lieu.lon, jd).alt;
        var elong = separation(lu, so);
        var niveau = (age >= 20 && alt >= 7 && elong >= 10) ? 2 : (age >= 15 && alt >= 4 && elong >= 7.5) ? 1 : 0;
        if (niveau) verdict = { soir: sol.set, niveau: niveau, age: age, alt: alt };
      }
      var li = document.createElement('li');
      var gauche = '<span><b>Nouvelle lune : ' + NE.dateCourte(nl) + ' ' + nl.getFullYear() + '</b> à ' + NE.heure(nl) + '</span>';
      var droite = verdict ?
        '<span>Croissant ' + (verdict.niveau === 2 ? '<b style="color:var(--vert)">probablement visible à l\'œil nu</b>' : '<b style="color:var(--or)">difficile (jumelles)</b>') +
        ' le soir du <b>' + verdict.soir.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + '</b>' +
        ' <span class="legende">(âge ' + Math.round(verdict.age) + ' h, hauteur ' + Math.round(verdict.alt) + '°)</span></span>' :
        '<span class="legende">Croissant visible à partir du 3ᵉ soir environ</span>';
      li.innerHTML = gauche + droite;
      ul.appendChild(li);
    }
  }

  majHeros(new Date());
  dessinerCalendrier();
  pleinesLunes();
  dessinerSchema();
  croissants();
})();
