/* =========================================================
   Nuit Étoilée — moteur de calcul astronomique
   Formules simplifiées (Meeus, JPL/Standish) : précision
   de l'ordre d'un degré, largement suffisante pour l'œil nu.
   ========================================================= */
(function (global) {
  'use strict';

  var RAD = Math.PI / 180;
  var DEG = 180 / Math.PI;

  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function sind(x) { return Math.sin(x * RAD); }
  function cosd(x) { return Math.cos(x * RAD); }

  /* ---------- Temps ---------- */
  function julianDate(date) { return date.getTime() / 86400000 + 2440587.5; }
  function centuries(jd) { return (jd - 2451545.0) / 36525; }
  function dateFromJD(jd) { return new Date((jd - 2440587.5) * 86400000); }

  // Temps sidéral moyen de Greenwich (degrés)
  function gmst(jd) {
    var T = centuries(jd);
    return norm360(280.46061837 + 360.98564736629 * (jd - 2451545) +
      0.000387933 * T * T - T * T * T / 38710000);
  }

  function obliquity(jd) {
    var T = centuries(jd);
    return 23.439291 - 0.0130042 * T;
  }

  /* ---------- Conversions de coordonnées ---------- */
  // écliptique (lon, lat en degrés) -> équatorial (ra en heures, dec en degrés)
  function eclToEq(lon, lat, jd) {
    var e = obliquity(jd) * RAD, l = lon * RAD, b = lat * RAD;
    var x = Math.cos(b) * Math.cos(l);
    var y = Math.cos(e) * Math.cos(b) * Math.sin(l) - Math.sin(e) * Math.sin(b);
    var z = Math.sin(e) * Math.cos(b) * Math.sin(l) + Math.cos(e) * Math.sin(b);
    return { ra: norm360(Math.atan2(y, x) * DEG) / 15, dec: Math.asin(z) * DEG };
  }

  // équatorial -> horizontal (alt, az en degrés ; az mesuré depuis le Nord vers l'Est)
  function eqToHor(ra, dec, lat, lon, jd) {
    var lst = norm360(gmst(jd) + lon);
    var H = (lst - ra * 15) * RAD;
    var d = dec * RAD, p = lat * RAD;
    var sinAlt = Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(H);
    var alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    var y = -Math.cos(d) * Math.sin(H);
    var x = Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H);
    return { alt: alt * DEG, az: norm360(Math.atan2(y, x) * DEG) };
  }

  /* ---------- Soleil ---------- */
  function sun(jd) {
    var T = centuries(jd);
    var L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    var M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sind(M) +
      (0.019993 - 0.000101 * T) * sind(2 * M) + 0.000289 * sind(3 * M);
    var lon = norm360(L0 + C);
    var e = 0.016708634 - 0.000042037 * T;
    var dist = 1.000001018 * (1 - e * e) / (1 + e * cosd(M + C));
    var eq = eclToEq(lon, 0, jd);
    return { lon: lon, lat: 0, dist: dist, ra: eq.ra, dec: eq.dec, M: M };
  }

  /* ---------- Lune ---------- */
  function moon(jd) {
    var T = centuries(jd);
    var Lp = norm360(218.3164477 + 481267.88123421 * T);
    var D = norm360(297.8501921 + 445267.1114034 * T);
    var M = norm360(357.5291092 + 35999.0502909 * T);
    var Mp = norm360(134.9633964 + 477198.8675055 * T);
    var F = norm360(93.2720950 + 483202.0175233 * T);

    var lon = Lp
      + 6.288774 * sind(Mp)
      + 1.274027 * sind(2 * D - Mp)
      + 0.658314 * sind(2 * D)
      + 0.213618 * sind(2 * Mp)
      - 0.185116 * sind(M)
      - 0.114332 * sind(2 * F)
      + 0.058793 * sind(2 * D - 2 * Mp)
      + 0.057066 * sind(2 * D - M - Mp)
      + 0.053322 * sind(2 * D + Mp)
      + 0.045758 * sind(2 * D - M)
      - 0.040923 * sind(M - Mp)
      - 0.034720 * sind(D)
      - 0.030383 * sind(M + Mp)
      + 0.015327 * sind(2 * D - 2 * F)
      + 0.010980 * sind(Mp - 2 * F)
      + 0.010675 * sind(4 * D - Mp);

    var lat = 5.128122 * sind(F)
      + 0.280602 * sind(Mp + F)
      + 0.277693 * sind(Mp - F)
      + 0.173237 * sind(2 * D - F)
      + 0.055413 * sind(2 * D - Mp + F)
      + 0.046271 * sind(2 * D - Mp - F)
      + 0.032573 * sind(2 * D + F)
      + 0.017198 * sind(2 * Mp + F);

    var dist = 385000.56
      - 20905.355 * cosd(Mp)
      - 3699.111 * cosd(2 * D - Mp)
      - 2955.968 * cosd(2 * D)
      - 569.925 * cosd(2 * Mp);

    lon = norm360(lon);
    var eq = eclToEq(lon, lat, jd);
    return { lon: lon, lat: lat, dist: dist, ra: eq.ra, dec: eq.dec };
  }

  // Élongation Lune-Soleil (0 = nouvelle lune, 180 = pleine lune)
  function moonElongation(jd) {
    return norm360(moon(jd).lon - sun(jd).lon);
  }

  var SYNODIC = 29.530588853;

  function moonPhase(date) {
    var jd = julianDate(date);
    var s = sun(jd), m = moon(jd);
    var elong = norm360(m.lon - s.lon);
    // angle de phase réel (tient compte de la latitude lunaire)
    var cosPsi = cosd(m.lat) * cosd(m.lon - s.lon);
    var psi = Math.acos(cosPsi) * DEG;
    var i = Math.atan2(s.dist * 149597870.7 * sind(psi),
      m.dist - s.dist * 149597870.7 * cosd(psi)) * DEG;
    var illum = (1 + cosd(i)) / 2;
    var age = elong / 360 * SYNODIC;
    return {
      elongation: elong,
      illumination: illum,
      age: age,
      waxing: elong < 180,
      name: phaseName(elong),
      emoji: phaseEmoji(elong),
      distance: m.dist
    };
  }

  function phaseName(e) {
    if (e < 6 || e >= 354) return 'Nouvelle lune';
    if (e < 84) return 'Premier croissant';
    if (e < 96) return 'Premier quartier';
    if (e < 174) return 'Lune gibbeuse croissante';
    if (e < 186) return 'Pleine lune';
    if (e < 264) return 'Lune gibbeuse décroissante';
    if (e < 276) return 'Dernier quartier';
    return 'Dernier croissant';
  }

  function phaseEmoji(e) {
    var list = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];
    return list[Math.floor(norm360(e + 22.5) / 45) % 8];
  }

  // Trouve le prochain instant où l'élongation vaut "target" (0, 90, 180, 270)
  function nextPhase(date, target) {
    var jd = julianDate(date);
    var e = moonElongation(jd);
    var diff = norm360(target - e);
    if (diff < 0.5) diff += 360;
    var t = jd + diff / 360 * SYNODIC;
    // affinage par la méthode de la sécante (vitesse moyenne ~12,19°/jour)
    for (var k = 0; k < 8; k++) {
      var d = norm360(moonElongation(t) - target + 180) - 180;
      t -= d / 12.190749;
      if (Math.abs(d) < 0.0005) break;
    }
    return dateFromJD(t);
  }

  /* ---------- Planètes (éléments képlériens JPL, 1800-2050) ---------- */
  // a (UA), e, I, L, longitude du périhélie, nœud — valeur J2000 et taux/siècle
  var ELEMENTS = {
    mercure: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
    venus: [0.72333566, 0.00000390, 0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
    terre: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0.0, 0.0],
    mars: [1.52371034, 0.00001847, 0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
    jupiter: [5.20288700, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
    saturne: [9.53667594, -0.00125060, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
    uranus: [19.18916464, -0.00196176, 0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589],
    neptune: [30.06992276, 0.00026291, 0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664]
  };

  function solveKepler(M, e) {
    var E = M + e * Math.sin(M);
    for (var i = 0; i < 12; i++) {
      var dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-10) break;
    }
    return E;
  }

  // Position héliocentrique écliptique (UA)
  function heliocentric(name, jd) {
    var el = ELEMENTS[name], T = centuries(jd);
    var a = el[0] + el[1] * T, e = el[2] + el[3] * T, I = el[4] + el[5] * T;
    var L = el[6] + el[7] * T, w = el[8] + el[9] * T, O = el[10] + el[11] * T;
    var omega = w - O;
    var M = norm360(L - w);
    if (M > 180) M -= 360;
    var E = solveKepler(M * RAD, e);
    var xp = a * (Math.cos(E) - e);
    var yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    var co = Math.cos(omega * RAD), so = Math.sin(omega * RAD);
    var cO = Math.cos(O * RAD), sO = Math.sin(O * RAD);
    var cI = Math.cos(I * RAD), sI = Math.sin(I * RAD);
    return {
      x: (co * cO - so * sO * cI) * xp + (-so * cO - co * sO * cI) * yp,
      y: (co * sO + so * cO * cI) * xp + (-so * sO + co * cO * cI) * yp,
      z: (so * sI) * xp + (co * sI) * yp,
      a: a, e: e
    };
  }

  function planet(name, jd) {
    var p = heliocentric(name, jd), t = heliocentric('terre', jd);
    var x = p.x - t.x, y = p.y - t.y, z = p.z - t.z;
    var dist = Math.sqrt(x * x + y * y + z * z);
    var lon = norm360(Math.atan2(y, x) * DEG);
    var lat = Math.asin(z / dist) * DEG;
    var eq = eclToEq(lon, lat, jd);
    var r = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
    return { lon: lon, lat: lat, dist: dist, r: r, ra: eq.ra, dec: eq.dec, helio: p };
  }

  // Magnitude apparente approximative (formules de l'Astronomical Almanac simplifiées)
  function planetMagnitude(name, jd) {
    var p = planet(name, jd), t = heliocentric('terre', jd);
    var R = Math.sqrt(t.x * t.x + t.y * t.y + t.z * t.z);
    var cosi = (p.r * p.r + p.dist * p.dist - R * R) / (2 * p.r * p.dist);
    var i = Math.acos(Math.max(-1, Math.min(1, cosi))) * DEG;
    var base = { mercure: -0.42, venus: -4.40, mars: -1.52, jupiter: -9.40, saturne: -8.88, uranus: -7.19, neptune: -6.87 }[name];
    var coef = { mercure: 0.038, venus: 0.009, mars: 0.016, jupiter: 0.005, saturne: 0.044, uranus: 0.002, neptune: 0.0 }[name];
    return base + 5 * Math.log10(p.r * p.dist) + coef * i;
  }

  /* ---------- Lever / coucher ---------- */
  // Cherche les passages de l'altitude par "h0" sur 24 h à partir de "start"
  function riseSet(getRaDec, lat, lon, start, h0) {
    var jd0 = julianDate(start);
    var step = 1 / 144; // 10 minutes
    var res = { rise: null, set: null };
    var prev = altAt(jd0);
    for (var t = jd0 + step; t <= jd0 + 1 + 1e-9; t += step) {
      var cur = altAt(t);
      if ((prev - h0) * (cur - h0) < 0) {
        var a = t - step, b = t;
        for (var k = 0; k < 20; k++) {
          var m = (a + b) / 2;
          if ((altAt(a) - h0) * (altAt(m) - h0) <= 0) b = m; else a = m;
        }
        var when = dateFromJD((a + b) / 2);
        if (cur > prev && !res.rise) res.rise = when;
        if (cur < prev && !res.set) res.set = when;
      }
      prev = cur;
    }
    return res;
    function altAt(jd) { var p = getRaDec(jd); return eqToHor(p.ra, p.dec, lat, lon, jd).alt; }
  }

  global.Astro = {
    RAD: RAD, DEG: DEG, norm360: norm360,
    julianDate: julianDate, dateFromJD: dateFromJD, gmst: gmst,
    eclToEq: eclToEq, eqToHor: eqToHor,
    sun: sun, moon: moon, moonPhase: moonPhase, nextPhase: nextPhase,
    phaseName: phaseName, phaseEmoji: phaseEmoji, SYNODIC: SYNODIC,
    ELEMENTS: ELEMENTS, heliocentric: heliocentric, planet: planet,
    planetMagnitude: planetMagnitude, riseSet: riseSet
  };
})(typeof window !== 'undefined' ? window : globalThis);
