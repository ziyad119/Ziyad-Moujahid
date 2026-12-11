/* Nuit Étoilée — le grand quiz */
(function () {
  'use strict';
  var NE = window.NE;

  // [niveau, question, [réponses, la première est la bonne], explication]
  var Q = [
    [1, "Quelle est la planète la plus proche du Soleil ?", ["Mercure", "Vénus", "Mars", "La Terre"], "Mercure tourne à 58 millions de km du Soleil et fait le tour en seulement 88 jours."],
    [1, "Quelle est la plus grande planète du système solaire ?", ["Jupiter", "Saturne", "Neptune", "La Terre"], "Jupiter est si grande que plus de 1 300 Terres pourraient tenir à l'intérieur."],
    [1, "Combien de planètes tournent autour du Soleil ?", ["8", "9", "7", "10"], "Depuis 2006, Pluton est classée « planète naine » : il reste donc 8 planètes."],
    [1, "Quelle planète est surnommée la « planète rouge » ?", ["Mars", "Jupiter", "Vénus", "Mercure"], "Son sol est riche en oxyde de fer, autrement dit… de la rouille !"],
    [1, "Combien de temps faut-il à la Lune pour passer d'une pleine lune à la suivante ?", ["Environ 29,5 jours", "7 jours", "365 jours", "Exactement 30 jours"], "C'est le mois lunaire (ou synodique). C'est de lui que vient le mot « mois »."],
    [1, "Quelle est l'étoile la plus proche de la Terre ?", ["Le Soleil", "Sirius", "L'Étoile polaire", "Alpha du Centaure"], "Le Soleil est une étoile ! La suivante, Proxima du Centaure, est 270 000 fois plus loin."],
    [1, "Quelle planète possède les anneaux les plus spectaculaires ?", ["Saturne", "Jupiter", "Uranus", "Mars"], "Les quatre planètes géantes ont des anneaux, mais ceux de Saturne sont de loin les plus brillants."],
    [1, "Qu'est-ce qu'une « étoile filante » ?", ["Une poussière qui brûle dans l'atmosphère", "Une étoile qui tombe", "Une comète qui explose", "Un satellite en panne"], "Ce sont de minuscules grains, souvent plus petits qu'un grain de sable, qui s'échauffent en entrant dans l'atmosphère à plus de 40 km/s."],
    [1, "Comment s'appelle notre galaxie ?", ["La Voie lactée", "Andromède", "La Grande Ourse", "Le Nuage de Magellan"], "On la voit comme une bande laiteuse dans les ciels bien noirs. Elle contient entre 100 et 400 milliards d'étoiles."],
    [1, "Dans quelle direction le Soleil se lève-t-il ?", ["À l'est", "À l'ouest", "Au nord", "Au sud"], "Il se lève à l'est et se couche à l'ouest, à cause de la rotation de la Terre d'ouest en est."],
    [1, "Quel astronaute a marché le premier sur la Lune ?", ["Neil Armstrong", "Youri Gagarine", "Buzz Aldrin", "Thomas Pesquet"], "Le 21 juillet 1969 (heure de l'Europe), avec la mission Apollo 11. Buzz Aldrin l'a suivi quelques minutes plus tard."],
    [1, "Quelle constellation contient les trois étoiles du « Baudrier » ?", ["Orion", "La Grande Ourse", "Cassiopée", "Le Lion"], "Mintaka, Alnilam et Alnitak : trois noms d'origine arabe. Alnitak veut dire « la ceinture »."],
    [1, "Quelle planète est la plus chaude ?", ["Vénus", "Mercure", "Mars", "Jupiter"], "Vénus, avec environ 465 °C, à cause d'un effet de serre énorme. Mercure, plus proche du Soleil, n'a presque pas d'atmosphère pour garder la chaleur."],
    [1, "Pourquoi voit-on toujours la même face de la Lune ?", ["Elle tourne sur elle-même aussi vite qu'autour de la Terre", "Elle ne tourne pas sur elle-même", "L'autre face est toujours dans l'ombre", "C'est une illusion d'optique"], "On parle de « rotation synchrone ». La face cachée n'est pas sombre : elle reçoit autant de Soleil que l'autre."],
    [1, "Quel objet est le plus brillant dans le ciel nocturne après la Lune ?", ["Vénus", "Sirius", "Jupiter", "L'Étoile polaire"], "Vénus peut atteindre une magnitude de −4,6. Elle est parfois visible en plein jour si on sait où regarder."],
    [2, "Combien de temps met la lumière du Soleil pour arriver jusqu'à nous ?", ["Environ 8 minutes", "1 seconde", "1 heure", "1 jour"], "Exactement 8 minutes et 20 secondes en moyenne : on voit donc toujours le Soleil tel qu'il était il y a 8 minutes."],
    [2, "Sur quelle planète un jour dure-t-il plus longtemps qu'une année ?", ["Vénus", "Mercure", "Neptune", "Mars"], "Vénus tourne sur elle-même en 243 jours terrestres, mais fait le tour du Soleil en 225 jours."],
    [2, "Quelle étoile indique presque exactement le nord ?", ["L'Étoile polaire", "Sirius", "Véga", "Bételgeuse"], "Elle est à moins d'un degré du pôle Nord céleste. Sa hauteur au-dessus de l'horizon est égale à ta latitude."],
    [2, "Que signifie « Bételgeuse », nom d'origine arabe ?", ["La main (ou l'aisselle) du géant", "L'œil du taureau", "La perle", "Le gardien"], "Il vient de « yad al-jawzā' », la main d'al-Jawzā', un personnage géant de l'astronomie arabe ancienne."],
    [2, "Qu'est-ce qu'une année-lumière ?", ["Une distance", "Une durée", "Une vitesse", "Une luminosité"], "C'est la distance parcourue par la lumière en un an : environ 9 460 milliards de kilomètres."],
    [2, "Quelle planète tourne « couchée » sur le côté ?", ["Uranus", "Neptune", "Saturne", "Mars"], "Son axe est incliné de 98°. Chaque pôle vit 42 ans de jour puis 42 ans de nuit."],
    [2, "Quel savant a observé le premier les lunes de Jupiter, en 1610 ?", ["Galilée", "Isaac Newton", "Copernic", "Albert Einstein"], "Avec sa petite lunette, Galilée a vu Io, Europe, Ganymède et Callisto. Une preuve que tout ne tourne pas autour de la Terre !"],
    [2, "Pourquoi y a-t-il des saisons sur Terre ?", ["L'axe de la Terre est incliné", "La Terre s'approche et s'éloigne du Soleil", "Le Soleil chauffe plus ou moins fort", "À cause de la Lune"], "L'axe est incliné de 23,4°. D'ailleurs, la Terre est au plus près du Soleil… début janvier, en plein hiver dans l'hémisphère nord !"],
    [2, "Quelle est la plus grande lune du système solaire ?", ["Ganymède", "La Lune", "Titan", "Europe"], "Ganymède, autour de Jupiter, est même plus grande que la planète Mercure."],
    [2, "Comment s'appelle le plus grand volcan connu du système solaire ?", ["Olympus Mons", "L'Etna", "Le Mauna Kea", "Maxwell Montes"], "Sur Mars, il culmine à environ 22 km d'altitude, presque trois fois l'Everest."],
    [2, "Quelle est l'étoile la plus brillante du ciel nocturne ?", ["Sirius", "Véga", "Bételgeuse", "Arcturus"], "Sirius, dans le Grand Chien, n'est qu'à 8,6 années-lumière. Les Égyptiens surveillaient son retour pour prévoir la crue du Nil."],
    [2, "Lors d'une éclipse de Soleil, qu'est-ce qui cache le Soleil ?", ["La Lune", "La Terre", "Vénus", "Un nuage de poussière"], "La Lune est 400 fois plus petite que le Soleil mais aussi 400 fois plus proche : elle peut donc le cacher exactement !"],
    [2, "Quel astronome musulman a donné son nom à un cratère de la Lune et calculé l'année solaire avec une grande précision au IXᵉ siècle ?", ["Al-Battani", "Ibn Sina", "Al-Khwarizmi", "Ibn Khaldoun"], "Al-Battani (Albategnius) mesura l'année à 365 j 5 h 46 min 24 s. Copernic le cite plusieurs fois dans son œuvre."],
    [2, "Que sont les Pléiades ?", ["Un amas d'étoiles jeunes", "Une galaxie", "Une constellation du zodiaque", "Une comète"], "Un amas d'environ 1 000 étoiles âgées d'à peine 100 millions d'années, dans le Taureau. On en voit 6 ou 7 à l'œil nu."],
    [2, "Quelle sonde est l'objet humain le plus lointain ?", ["Voyager 1", "Apollo 11", "Hubble", "Curiosity"], "Lancée en 1977, elle a quitté la bulle du Soleil et se trouve à plus de 24 milliards de km. Sa lumière met plus de 22 heures à nous arriver."],
    [2, "Qu'est-ce qu'un trou noir ?", ["Un objet dont même la lumière ne peut s'échapper", "Un trou dans l'espace vide", "Une étoile éteinte toute noire", "Une zone sans étoiles"], "Sa gravité est si forte qu'au-delà d'une limite, l'horizon des événements, rien ne ressort. Il y en a un géant au centre de notre galaxie."],
    [2, "Quelle est la vitesse de la lumière ?", ["Environ 300 000 km par seconde", "Environ 300 km par seconde", "Environ 3 000 km par heure", "Elle est infinie"], "Exactement 299 792,458 km/s. Elle ferait plus de 7 fois le tour de la Terre en une seconde."]
  ];

  var ecrans = { accueil: document.getElementById('ecran-accueil'), question: document.getElementById('ecran-question'), fin: document.getElementById('ecran-fin') };
  var partie = null;

  function record() { try { return +(localStorage.getItem('ne-quiz-record') || 0); } catch (e) { return 0; } }
  function majRecord() {
    var r = record();
    document.getElementById('record').textContent = r ? '🏆 Ton meilleur score : ' + r + ' / 10' : '';
  }
  majRecord();

  function melanger(t) {
    t = t.slice();
    for (var i = t.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = t[i]; t[i] = t[j]; t[j] = x; }
    return t;
  }

  function montrer(nom) {
    Object.keys(ecrans).forEach(function (k) { ecrans[k].hidden = k !== nom; });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function commencer(niveau) {
    var pool = Q.filter(function (q) { return !niveau || q[0] === niveau; });
    partie = { questions: melanger(pool).slice(0, 10), i: 0, score: 0, niveau: niveau };
    montrer('question');
    poser();
  }

  function poser() {
    var q = partie.questions[partie.i];
    document.getElementById('q-num').textContent = 'Question ' + (partie.i + 1) + ' / ' + partie.questions.length;
    document.getElementById('q-score').textContent = '⭐ ' + partie.score;
    document.getElementById('q-barre').style.width = (partie.i / partie.questions.length * 100) + '%';
    document.getElementById('q-texte').textContent = q[1];
    var expl = document.getElementById('q-expl'); expl.classList.remove('visible');
    document.getElementById('q-suivant').hidden = true;
    var box = document.getElementById('q-choix'); box.innerHTML = '';
    var choix = melanger(q[2].map(function (t, k) { return { t: t, bon: k === 0 }; }));
    choix.forEach(function (c, k) {
      var b = document.createElement('button');
      b.innerHTML = '<span class="lettre">' + 'ABCD'[k] + '</span><span></span>';
      b.lastChild.textContent = c.t;
      b.addEventListener('click', function () { repondre(b, c.bon, q); });
      b._bon = c.bon;
      box.appendChild(b);
    });
    box.firstChild.focus({ preventScroll: true });
  }

  function repondre(btn, bon, q) {
    var boutons = document.querySelectorAll('#q-choix button');
    boutons.forEach(function (b) { b.disabled = true; if (b._bon) b.classList.add('bon'); });
    if (bon) { partie.score++; } else { btn.classList.add('faux'); }
    document.getElementById('q-score').textContent = '⭐ ' + partie.score;
    var expl = document.getElementById('q-expl');
    expl.innerHTML = '<strong>' + (bon ? '✅ Bravo !' : '❌ Pas tout à fait.') + '</strong> <span></span>';
    expl.lastChild.textContent = q[3];
    expl.classList.add('visible');
    var suiv = document.getElementById('q-suivant');
    suiv.textContent = partie.i + 1 < partie.questions.length ? 'Question suivante →' : 'Voir mon résultat →';
    suiv.hidden = false; suiv.focus({ preventScroll: true });
    if (navigator.vibrate && !bon) navigator.vibrate(60);
  }

  document.getElementById('q-suivant').addEventListener('click', function () {
    partie.i++;
    if (partie.i < partie.questions.length) poser(); else finir();
  });

  function finir() {
    var s = partie.score, n = partie.questions.length;
    document.getElementById('q-barre').style.width = '100%';
    montrer('fin');
    document.getElementById('f-score').textContent = s + ' / ' + n;
    var niveaux = [
      [10, '🌟 Maître des étoiles !', 'Score parfait. Tu pourrais guider des voyageurs dans le désert rien qu\'avec le ciel.'],
      [8, '🔭 Astronome confirmé', 'Impressionnant ! Encore un peu et c\'est le sans-faute.'],
      [6, '🚀 Bel explorateur', 'Tu connais bien le ciel. Une petite visite des constellations et tu seras imbattable.'],
      [4, '🌙 Apprenti astronome', 'Bon début ! Les explications t\'ont sûrement appris plein de choses.'],
      [0, '🌱 Graine d\'étoile', 'Chaque astronome a commencé un jour. Rejoue : les questions changent à chaque partie !']
    ];
    var niv = niveaux.filter(function (x) { return s >= x[0]; })[0];
    document.getElementById('f-titre').textContent = niv[1];
    document.getElementById('f-texte').textContent = niv[2];
    var r = record(), fr = document.getElementById('f-record');
    if (s > r) { try { localStorage.setItem('ne-quiz-record', s); } catch (e) { /* rien */ } fr.textContent = r ? '🏆 Nouveau record ! (ancien : ' + r + ')' : '🏆 Premier record enregistré !'; }
    else fr.textContent = '🏆 Ton record : ' + r + ' / 10';
    majRecord();
  }

  document.querySelectorAll('[data-niveau]').forEach(function (b) {
    b.addEventListener('click', function () { commencer(+b.getAttribute('data-niveau')); });
  });
  document.getElementById('rejouer').addEventListener('click', function () { commencer(partie ? partie.niveau : 0); });
  document.getElementById('partager').addEventListener('click', function () {
    var txt = 'J\'ai eu ' + partie.score + '/10 au grand quiz du ciel de Nuit Étoilée ! Tu fais mieux ? ✨';
    if (navigator.share) { navigator.share({ title: 'Nuit Étoilée', text: txt, url: location.href }).catch(function () {}); }
    else if (navigator.clipboard) { navigator.clipboard.writeText(txt + ' ' + location.href).then(function () { NE.toast('Copié ! Colle-le où tu veux.'); }); }
  });
})();
