/* Nuit Étoilée — page d'accueil */
(function () {
  'use strict';
  var A = window.Astro, NE = window.NE;

  var PLANETES = [['mercure', 'Mercure'], ['venus', 'Vénus'], ['mars', 'Mars'], ['jupiter', 'Jupiter'], ['saturne', 'Saturne']];
  var DIRS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  function direction(az) { return DIRS[Math.round(az / 45) % 8]; }

  var lieu = NE.lieuEnregistre();

  /* ---------- Sélecteur de ville ---------- */
  var select = document.getElementById('ville');
  function remplirVilles() {
    select.innerHTML = '';
    var connue = false;
    NE.VILLES.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v[0]; o.textContent = v[0];
      if (v[0] === lieu.nom) { o.selected = true; connue = true; }
      select.appendChild(o);
    });
    if (!connue) {
      var o = document.createElement('option');
      o.value = '__perso'; o.textContent = lieu.nom || 'Ma position'; o.selected = true;
      select.insertBefore(o, select.firstChild);
    }
  }
  remplirVilles();
  select.addEventListener('change', function () {
    var v = NE.VILLES.filter(function (x) { return x[0] === select.value; })[0];
    if (!v) return;
    lieu = { nom: v[0], lat: v[1], lon: v[2] };
    NE.enregistrerLieu(lieu);
    majCeSoir();
  });
  document.getElementById('me-localiser').addEventListener('click', function () {
    if (!navigator.geolocation) { NE.toast('La localisation n\'est pas disponible.'); return; }
    navigator.geolocation.getCurrentPosition(function (p) {
      lieu = { nom: 'Ma position', lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) };
      NE.enregistrerLieu(lieu); remplirVilles(); majCeSoir();
      NE.toast('Position trouvée ✓');
    }, function () { NE.toast('Impossible de te localiser.'); }, { timeout: 10000 });
  });

  /* ---------- Bloc « Ce soir » ---------- */
  function majCeSoir() {
    var maintenant = new Date();
    document.getElementById('date-du-jour').textContent = NE.dateLongue(maintenant);
    var ph = A.moonPhase(maintenant);
    NE.dessinerLune(document.getElementById('lune-mini'), ph.elongation, { taille: 110, sud: lieu.lat < 0 });
    document.getElementById('phase-nom').textContent = ph.name + ' · ' + Math.round(ph.illumination * 100) + ' %';

    var minuit = new Date(maintenant); minuit.setHours(0, 0, 0, 0);
    var soleil = A.riseSet(function (jd) { return A.sun(jd); }, lieu.lat, lieu.lon, minuit, -0.833);
    var lune = A.riseSet(function (jd) { return A.moon(jd); }, lieu.lat, lieu.lon, minuit, 0.125);

    var lignes = [
      ['🌅 Lever du Soleil', NE.heure(soleil.rise)],
      ['🌇 Coucher du Soleil', NE.heure(soleil.set)],
      ['🌙 Lever de la Lune', NE.heure(lune.rise)],
      ['🌘 Coucher de la Lune', NE.heure(lune.set)]
    ];

    // Planètes visibles cette nuit
    var debut = soleil.set ? new Date(soleil.set.getTime() + 40 * 60000) : new Date(minuit.getTime() + 20 * 3600000);
    var visibles = [];
    PLANETES.forEach(function (p) {
      for (var h = 0; h <= 11; h += 0.5) {
        var t = new Date(debut.getTime() + h * 3600000);
        var jd = A.julianDate(t);
        var s = A.eqToHor(A.sun(jd).ra, A.sun(jd).dec, lieu.lat, lieu.lon, jd);
        if (s.alt > -8) continue; // il fait encore jour
        var pos = A.planet(p[0], jd);
        var hz = A.eqToHor(pos.ra, pos.dec, lieu.lat, lieu.lon, jd);
        if (hz.alt > 8) { visibles.push(p[1] + ' (' + NE.heure(t) + ', ' + direction(hz.az) + ')'); break; }
      }
    });
    lignes.push(['🪐 Planètes visibles', visibles.length ? visibles.length + '' : 'aucune']);

    var ul = document.getElementById('infos-soir');
    ul.innerHTML = '';
    lignes.forEach(function (l) {
      var li = document.createElement('li');
      li.innerHTML = '<span></span><span></span>';
      li.children[0].textContent = l[0]; li.children[1].textContent = l[1];
      ul.appendChild(li);
    });
    if (visibles.length) {
      var li = document.createElement('li');
      li.style.display = 'block';
      li.innerHTML = '<span class="legende"></span>';
      li.firstChild.textContent = 'À partir de : ' + visibles.join(' · ');
      ul.appendChild(li);
    }

    var sec = ph.distance / 299792.458;
    document.getElementById('lumiere-lune').textContent = sec.toFixed(2).replace('.', ',') + ' s';
  }
  majCeSoir();
  setInterval(majCeSoir, 5 * 60000);

  /* ---------- Le savais-tu ? ---------- */
  var FAITS = [
    "La lumière du Soleil met environ 8 minutes et 20 secondes pour nous parvenir.",
    "Sur Vénus, un jour dure plus longtemps qu'une année : 243 jours terrestres pour un tour sur elle-même, 225 pour un tour du Soleil.",
    "Jupiter est si grosse que toutes les autres planètes tiendraient dedans.",
    "Saturne est moins dense que l'eau : dans une baignoire géante, elle flotterait.",
    "La Lune s'éloigne de la Terre d'environ 3,8 cm par an.",
    "On voit toujours la même face de la Lune, car elle tourne sur elle-même à la même vitesse qu'elle tourne autour de nous.",
    "Une étoile filante n'est pas une étoile : c'est un grain de poussière, souvent plus petit qu'un grain de sable, qui brûle dans l'atmosphère.",
    "Beaucoup d'étoiles portent des noms arabes : Aldébaran, Bételgeuse, Altaïr, Véga, Rigel, Deneb…",
    "Quand tu regardes la galaxie d'Andromède, tu vois une lumière partie il y a 2,5 millions d'années.",
    "Sur Mars, les couchers de Soleil sont bleus.",
    "Un jour sur Jupiter dure moins de 10 heures.",
    "L'Étoile polaire n'est pas l'étoile la plus brillante du ciel : elle n'est que 48ᵉ.",
    "Les empreintes des astronautes sur la Lune y resteront des millions d'années : il n'y a pas de vent pour les effacer.",
    "Neptune n'a fait qu'un seul tour du Soleil depuis sa découverte en 1846 : il lui faut 165 ans.",
    "Le Soleil représente 99,86 % de la masse de tout le système solaire.",
    "Il y a plus d'étoiles dans l'univers que de grains de sable sur toutes les plages de la Terre.",
    "L'astronome Al-Battani, au IXᵉ siècle, mesura la durée de l'année à 2 minutes et demie près.",
    "Une cuillère à café d'étoile à neutrons pèserait environ un milliard de tonnes.",
    "La Station spatiale internationale fait le tour de la Terre en 90 minutes : on peut la voir passer à l'œil nu.",
    "Mercure n'est pas la planète la plus chaude : c'est Vénus, à cause de son épais effet de serre (environ 465 °C)."
  ];
  var faitEl = document.getElementById('fait');
  var iFait = Math.floor(Math.random() * FAITS.length);
  function montrerFait() {
    faitEl.style.opacity = 0;
    setTimeout(function () { faitEl.textContent = FAITS[iFait % FAITS.length]; faitEl.style.opacity = 1; iFait++; }, 350);
  }
  montrerFait();
  setInterval(montrerFait, 9000);

  /* ---------- Compte à rebours éclipse ---------- */
  var eclipse = new Date(2027, 7, 2, 0, 0, 0);
  var compte = document.getElementById('compte-eclipse');
  function majCompte() {
    var d = eclipse - new Date();
    if (d <= 0) { compte.innerHTML = '<div><b>🌑</b><small>C\'est aujourd\'hui !</small></div>'; return; }
    var j = Math.floor(d / 86400000), h = Math.floor(d / 3600000) % 24, m = Math.floor(d / 60000) % 60, s = Math.floor(d / 1000) % 60;
    compte.innerHTML = [[j, 'jours'], [h, 'heures'], [m, 'minutes'], [s, 'secondes']].map(function (x) {
      return '<div><b>' + x[0] + '</b><small>' + x[1] + '</small></div>';
    }).join('');
  }
  majCompte();
  setInterval(majCompte, 1000);

  /* ---------- Prochains événements ---------- */
  function prochaineSaison(depuis, cible) {
    // cherche quand la longitude du Soleil atteint "cible" (0, 90, 180, 270)
    var jd = A.julianDate(depuis);
    var lon = A.sun(jd).lon;
    var diff = A.norm360(cible - lon);
    var t = jd + diff / 0.9856;
    for (var i = 0; i < 6; i++) {
      var d = A.norm360(A.sun(t).lon - cible + 180) - 180;
      t -= d / 0.9856;
    }
    return A.dateFromJD(t);
  }
  function prochaineOpposition(nom, depuis) {
    var jd0 = A.julianDate(depuis), prev = null;
    for (var j = 0; j < 800; j++) {
      var jd = jd0 + j;
      var e = A.norm360(A.planet(nom, jd).lon - A.sun(jd).lon);
      // l'élongation d'une planète extérieure diminue : on cherche le passage sous 180°
      if (prev !== null && prev >= 180 && e < 180 && prev - e < 10) return A.dateFromJD(jd);
      prev = e;
    }
    return null;
  }

  var maintenant = new Date();
  var an = maintenant.getFullYear();
  var EVTS = [];
  var PLUIES = [
    [0, 3, 'Quadrantides', 'Jusqu\'à 100 étoiles filantes par heure, mais le pic est très court.'],
    [3, 22, 'Lyrides', 'Une des plus anciennes pluies connues : observée depuis 2 700 ans.'],
    [4, 6, 'Êta Aquarides', 'Des poussières laissées par la comète de Halley.'],
    [7, 12, 'Perséides', 'La star de l\'été : nuits douces et jusqu\'à 100 météores par heure.'],
    [9, 21, 'Orionides', 'Encore des miettes de la comète de Halley, très rapides.'],
    [10, 17, 'Léonides', 'Célèbres pour leurs « tempêtes » historiques de milliers de météores.'],
    [11, 14, 'Géminides', 'La plus riche de l\'année : jusqu\'à 150 étoiles filantes par heure.']
  ];
  [an, an + 1].forEach(function (y) {
    PLUIES.forEach(function (p) {
      var d = new Date(y, p[0], p[1], 23, 0, 0);
      EVTS.push({ date: d, titre: '☄️ Étoiles filantes : ' + p[2], texte: p[3] });
    });
  });
  var depuisHier = new Date(maintenant.getTime() - 86400000);
  [[0, '🌑 Nouvelle lune', 'Nuit noire : le meilleur moment pour voir la Voie lactée.'],
   [90, '🌓 Premier quartier', 'Idéal pour observer les cratères aux jumelles, le long de l\'ombre.'],
   [180, '🌕 Pleine lune', 'La Lune se lève au coucher du Soleil et brille toute la nuit.'],
   [270, '🌗 Dernier quartier', 'La Lune se lève vers minuit et reste visible le matin.']].forEach(function (p) {
    var d = A.nextPhase(maintenant, p[0]);
    EVTS.push({ date: d, titre: p[1], texte: p[2], precis: true });
    EVTS.push({ date: A.nextPhase(new Date(d.getTime() + 86400000), p[0]), titre: p[1], texte: p[2], precis: true });
  });
  [[0, '🌸 Équinoxe de printemps', 'Le jour et la nuit ont presque la même durée.'],
   [90, '☀️ Solstice d\'été', 'Le jour le plus long de l\'année dans l\'hémisphère nord.'],
   [180, '🍂 Équinoxe d\'automne', 'Retour à l\'équilibre entre le jour et la nuit.'],
   [270, '❄️ Solstice d\'hiver', 'La nuit la plus longue : parfait pour observer !']].forEach(function (s) {
    EVTS.push({ date: prochaineSaison(maintenant, s[0]), titre: s[1], texte: s[2], precis: true });
  });
  [['mars', 'Mars'], ['jupiter', 'Jupiter'], ['saturne', 'Saturne']].forEach(function (p) {
    var d = prochaineOpposition(p[0], depuisHier);
    if (d) EVTS.push({ date: d, titre: '🪐 Opposition de ' + p[1], texte: p[1] + ' est au plus près et visible toute la nuit, à son plus brillant.' });
  });

  EVTS = EVTS.filter(function (e) { return e.date > depuisHier; })
    .sort(function (a, b) { return a.date - b.date; })
    .slice(0, 7);

  var MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  var cont = document.getElementById('evenements');
  EVTS.forEach(function (e) {
    var jours = Math.round((new Date(e.date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    var dans = jours === 0 ? 'aujourd\'hui' : jours === 1 ? 'demain' : jours < 0 ? 'en cours' : 'dans ' + jours + ' j';
    var div = document.createElement('div');
    div.className = 'carte evt apparait visible';
    div.innerHTML = '<div class="evt-date"><b>' + e.date.getDate() + '</b><small>' + MOIS[e.date.getMonth()] + '</small></div>' +
      '<div><span class="puce dans">' + dans + '</span><h3></h3><p></p></div>';
    div.querySelector('h3').textContent = e.titre;
    div.querySelector('p').textContent = e.texte + (e.precis ? ' (' + NE.heure(e.date) + ')' : '');
    cont.appendChild(div);
  });
})();
