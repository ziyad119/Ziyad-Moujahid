/* Majorelle Arcade — page d'accueil */
(function () {
  'use strict';
  var A = window.Arcade, P = A.profil, $ = function (id) { return document.getElementById(id); };

  /* ---------- Illustrations des jeux (viewBox 300×170) ---------- */
  var ILLU = {
    dune: '<defs><linearGradient id="cd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a5c"/><stop offset="1" stop-color="#ffd36e"/></linearGradient></defs>' +
      '<rect width="300" height="170" fill="url(#cd)"/><circle cx="230" cy="52" r="24" fill="#fff6e6" opacity=".9"/>' +
      '<path d="M0 120 Q60 88 130 112 T300 100 V170 H0z" fill="#f0a040"/><path d="M0 140 Q80 112 170 136 T300 128 V170 H0z" fill="#d9822b"/>' +
      '<path d="M40 104v-34M40 84c-8 0-10-8-10-14M40 78c8 0 10-8 10-14" stroke="#2f8f5b" stroke-width="7" stroke-linecap="round" fill="none"/>' +
      '<g class="saute"><ellipse cx="150" cy="104" rx="20" ry="11" fill="#b8652a"/><circle cx="170" cy="96" r="9" fill="#b8652a"/><path d="M165 89l-4-14 9 9zM173 88l2-14 5 12z" fill="#b8652a" stroke="#c98a3a" stroke-width="1.5"/><circle cx="173" cy="95" r="1.8" fill="#3b2410"/><path d="M131 102c-12-4-18 2-22 8" stroke="#b8652a" stroke-width="7" stroke-linecap="round" fill="none"/></g>' +
      '<circle cx="200" cy="80" r="5" fill="#7c3a12"/><circle cx="216" cy="72" r="5" fill="#7c3a12"/><circle cx="232" cy="80" r="5" fill="#7c3a12"/>',
    zellige: '<rect width="300" height="170" fill="#0f2f3a"/>' +
      (function () { var s = '', c = ['#22c29a', '#4a3ef0', '#ffb820', '#e2603a']; for (var y = 0; y < 4; y++) for (var x = 0; x < 7; x++) { var cx = 24 + x * 42, cy = 22 + y * 42, k = (x + y) % 4; s += '<g transform="translate(' + cx + ' ' + cy + ')"><rect x="-19" y="-19" width="38" height="38" rx="5" fill="#16404d"/>' + ((x + y) % 2 ? '<path d="M-19 0H19" stroke="' + c[k] + '" stroke-width="8"/>' : '<path d="M0 -19V0H19" stroke="' + c[k] + '" stroke-width="8" fill="none"/>') + '</g>'; } return s; })() +
      '<circle cx="150" cy="85" r="18" fill="#fff6e6"/><circle cx="150" cy="85" r="9" fill="#22c29a"/>',
    lanternes: '<rect width="300" height="170" fill="#1c1240"/>' +
      [[60, 70, '#ffb820'], [150, 50, '#e2603a'], [240, 72, '#22c29a'], [105, 125, '#ff6f9c'], [200, 125, '#ffb820']].map(function (l, i) {
        return '<g class="lueur" style="animation-delay:' + (i * .3) + 's"><circle cx="' + l[0] + '" cy="' + l[1] + '" r="30" fill="' + l[2] + '" opacity=".22"/><path d="M' + (l[0] - 12) + ' ' + (l[1] - 14) + 'h24l5 14-5 14h-24l-5-14z" fill="' + l[2] + '" stroke="#5a2e0a" stroke-width="2"/><path d="M' + l[0] + ' ' + (l[1] - 26) + 'v12" stroke="#c8862a" stroke-width="2"/><circle cx="' + l[0] + '" cy="' + l[1] + '" r="5" fill="#fff3c4"/></g>';
      }).join(''),
    orbite: '<rect width="300" height="170" fill="#0d0a2e"/>' +
      (function () { var s = ''; for (var i = 0; i < 40; i++) s += '<circle cx="' + ((i * 73) % 300) + '" cy="' + ((i * 41) % 170) + '" r="' + (i % 3 ? 0.8 : 1.4) + '" fill="#fff" opacity=".6"/>'; return s; })() +
      '<circle cx="150" cy="85" r="66" fill="none" stroke="#6f66ff" stroke-width="2" stroke-dasharray="5 7"/><circle cx="150" cy="85" r="42" fill="none" stroke="#6f66ff" stroke-width="2" stroke-dasharray="5 7"/>' +
      '<circle cx="150" cy="85" r="22" fill="#4a3ef0"/><rect x="140" y="75" width="20" height="20" fill="#ffb820" transform="rotate(45 150 85)"/>' +
      '<g class="tourne" style="transform-origin:150px 85px"><circle cx="216" cy="85" r="7" fill="#fff"/><circle cx="216" cy="85" r="14" fill="#ffd36e" opacity=".35"/></g>' +
      '<path d="M100 40l8-6 8 4-2 9-9 2z" fill="#b8573a"/><path d="M190 130l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffd36e"/>',
    souk: '<rect width="300" height="170" fill="#3a1030"/>' +
      '<g transform="rotate(-8 95 85)"><rect x="60" y="30" width="70" height="100" rx="12" fill="#4a3ef0" stroke="#ffb820" stroke-width="3"/><rect x="80" y="62" width="30" height="30" fill="none" stroke="#ffb820" stroke-width="3" transform="rotate(45 95 77)"/></g>' +
      '<g transform="rotate(6 205 85)"><rect x="170" y="30" width="70" height="100" rx="12" fill="#fff6e6" stroke="#f1d9a8" stroke-width="3"/><path d="M188 76h34l-3 24a6 6 0 0 1-6 5h-16a6 6 0 0 1-6-5z" fill="#c9cdd6" stroke="#6b7280" stroke-width="2"/><path d="M193 76c0-9 5-14 12-14s12 5 12 14" fill="#e5e7eb" stroke="#6b7280" stroke-width="2"/><path d="M222 80c6-2 10-6 12-12" stroke="#6b7280" stroke-width="3" fill="none"/></g>' +
      '<circle cx="150" cy="140" r="4" fill="#ff6f9c"/><circle cx="135" cy="148" r="3" fill="#ffb820"/><circle cx="165" cy="148" r="3" fill="#22c29a"/>'
  };

  var GRAND_LOGO = '<svg viewBox="0 0 400 400" class="etoile-geante">' +
    '<g class="tourne-lent" style="transform-origin:200px 200px">' +
    '<rect x="70" y="70" width="260" height="260" rx="18" fill="#4a3ef0"/><rect x="70" y="70" width="260" height="260" rx="18" fill="#ffb820" transform="rotate(45 200 200)"/>' +
    '<rect x="110" y="110" width="180" height="180" rx="14" fill="#120e3d"/><rect x="110" y="110" width="180" height="180" rx="14" fill="#22c29a" transform="rotate(45 200 200)"/>' +
    '<rect x="150" y="150" width="100" height="100" rx="10" fill="#e2603a"/><rect x="150" y="150" width="100" height="100" rx="10" fill="#4a3ef0" transform="rotate(45 200 200)"/></g>' +
    '<circle cx="200" cy="200" r="34" fill="#fff6e6"/>' +
    '<g class="flotte"><path d="M322 40v18" stroke="#c8862a" stroke-width="3"/><path d="M306 58h32l7 22-7 22h-32l-7-22z" fill="#ffb820" stroke="#5a2e0a" stroke-width="3"/><circle cx="322" cy="80" r="8" fill="#fff3c4"/><circle cx="322" cy="80" r="40" fill="#ffb820" opacity=".15"/></g>' +
    '<g class="flotte" style="animation-delay:-1.5s"><path d="M70 300v14" stroke="#c8862a" stroke-width="3"/><path d="M58 314h24l5 16-5 16h-24l-5-16z" fill="#e2603a" stroke="#5a2e0a" stroke-width="3"/><circle cx="70" cy="330" r="6" fill="#fff3c4"/></g>' +
    '</svg>';

  /* ---------- Rendu ---------- */
  function rendre() {
    var niv = A.niveau(), xpBas = A.xpPourNiveau(niv), xpHaut = A.xpPourNiveau(niv + 1);
    var pct = Math.max(0, Math.min(100, Math.round((P.xp - xpBas) / (xpHaut - xpBas) * 100)));
    var nom = P.pseudo || 'Joueur';
    $('mini-pseudo').textContent = nom;
    $('mini-niv').textContent = 'Niv. ' + niv;

    var defiFait = P.defi.jour === A.jourCle();
    $('chiffres').innerHTML =
      '<span class="pastille">' + A.icone('etoile') + ' Niveau ' + niv + '</span>' +
      '<span class="pastille">' + A.icone('trophee') + ' ' + P.badges.length + ' / ' + A.BADGES.length + ' badges</span>' +
      '<span class="pastille">' + A.icone('flamme') + ' Série ' + (P.defi.serie || 0) + ' j</span>';

    $('grille-jeux').innerHTML = A.JEUX.map(function (j, i) {
      var rec = P.records[j.id] || 0;
      return '<a class="carte-jeu" href="' + j.fichier + '" style="--c:' + j.couleur + ';--d:' + (i * 70) + 'ms">' +
        '<div class="carte-jeu-illu"><svg viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + ILLU[j.id] + '</svg>' +
        (P.joues[j.id] ? '' : '<span class="nouveau">Nouveau</span>') + '</div>' +
        '<div class="carte-jeu-txt"><span class="genre">' + j.genre + '</span><h3>' + j.nom + '</h3><p>' + j.accroche + '</p>' +
        '<div class="carte-jeu-bas"><span class="pastille">' + A.icone('trophee') + ' ' + (rec ? 'Record : ' + rec + ' ' + j.unite : 'Pas encore joué') + '</span>' +
        '<span class="jouer-fleche">' + A.icone('jouer') + '</span></div></div></a>';
    }).join('');

    var flammes = '';
    for (var k = 0; k < 7; k++) flammes += '<span class="jour' + (k < Math.min(7, P.defi.serie || 0) ? ' allume' : '') + '">' + A.icone('flamme') + '</span>';
    $('defi').innerHTML =
      '<div class="defi-txt"><span class="surtitre">' + A.icone('calendrier') + ' Défi du jour</span>' +
      '<h2 id="t-defi">' + (defiFait ? 'Défi réussi, bravo !' : 'Le motif du jour t\'attend') + '</h2>' +
      '<p class="intro">' + (defiFait ? 'Reviens demain pour un nouveau motif et garde ta série.' : 'Un grand zellige 7×7, le même pour tout le monde aujourd\'hui. Réussis-le pour gagner <b>+50 XP</b> et allonger ta série.') + '</p>' +
      '<div class="flammes" aria-label="Série de ' + (P.defi.serie || 0) + ' jours">' + flammes + '</div></div>' +
      '<a class="bouton ' + (defiFait ? 'bouton-clair' : 'bouton-safran') + '" href="jeux/zellige.html#defi">' + (defiFait ? 'Rejouer le motif' : 'Relever le défi') + '</a>';
    $('btn-defi').textContent = defiFait ? 'Défi réussi ✓' : 'Défi du jour';

    $('carte-joueur').innerHTML =
      '<div class="cj-haut"><div class="avatar">' + A.logoSVG(64) + '<span>' + niv + '</span></div>' +
      '<div style="flex:1"><label for="pseudo" class="surtitre">Ton pseudo</label>' +
      '<input type="text" id="pseudo" maxlength="18" placeholder="Écris ton pseudo" value="' + A.echapper(P.pseudo) + '" autocomplete="nickname"></div></div>' +
      '<div class="xp"><div class="xp-txt"><b>Niveau ' + niv + '</b><span>' + P.xp + ' / ' + xpHaut + ' XP</span></div>' +
      '<div class="xp-barre" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Progression vers le niveau ' + (niv + 1) + '"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="stats"><div><b>' + P.parties + '</b><small>parties</small></div><div><b>' + Object.keys(P.joues).length + '/' + A.JEUX.length + '</b><small>jeux testés</small></div><div><b>' + (P.defi.serie || 0) + '</b><small>jours de série</small></div></div>';
    $('pseudo').addEventListener('change', function () {
      P.pseudo = this.value.trim().slice(0, 18); A.sauver(); rendre(); A.toast('Pseudo enregistré : ' + (P.pseudo || 'Joueur'));
    });

    $('badges-txt').textContent = P.badges.length ? 'Tu en as ' + P.badges.length + ' sur ' + A.BADGES.length + '. Les autres se cachent dans les jeux.' : 'Joue ta première partie pour décrocher ton premier badge.';
    $('grille-badges').innerHTML = A.BADGES.map(function (b) {
      var ok = P.badges.indexOf(b.id) >= 0;
      return '<div class="badge' + (ok ? ' ok' : '') + '"><span class="badge-ic">' + A.icone(ok ? 'trophee' : 'etoile') + '</span><div><b>' + b.nom + '</b><small>' + b.desc + '</small></div></div>';
    }).join('');
  }

  $('logo').insertAdjacentHTML('afterbegin', A.logoSVG(34));
  $('heros-art').innerHTML = GRAND_LOGO;
  $('btn-reset').addEventListener('click', function () {
    if (!confirm('Effacer ton pseudo, tes records et tes badges ?')) return;
    try { localStorage.removeItem('majorelle-profil-v1'); } catch (e) {}
    location.reload();
  });
  rendre();
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
})();
