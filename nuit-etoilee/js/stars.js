/* =========================================================
   Nuit Étoilée — catalogue d'étoiles et de constellations
   Coordonnées J2000 : ascension droite (heures), déclinaison (°),
   magnitude visuelle approximative.
   ========================================================= */
(function (global) {
  'use strict';

  var S = {
    // Orion
    betelgeuse: [5.919, 7.41, 0.5, 'Bételgeuse'], rigel: [5.242, -8.20, 0.13, 'Rigel'],
    bellatrix: [5.419, 6.35, 1.64, 'Bellatrix'], mintaka: [5.533, -0.30, 2.23, 'Mintaka'],
    alnilam: [5.603, -1.20, 1.69, 'Alnilam'], alnitak: [5.679, -1.94, 1.77, 'Alnitak'],
    saiph: [5.796, -9.67, 2.07, 'Saïph'], meissa: [5.585, 9.93, 3.33, 'Meissa'],
    // Grande Ourse
    dubhe: [11.062, 61.75, 1.79, 'Dubhe'], merak: [11.031, 56.38, 2.37, 'Merak'],
    phecda: [11.897, 53.69, 2.44, 'Phecda'], megrez: [12.257, 57.03, 3.31, 'Megrez'],
    alioth: [12.900, 55.96, 1.77, 'Alioth'], mizar: [13.399, 54.93, 2.23, 'Mizar'],
    alkaid: [13.792, 49.31, 1.86, 'Alkaïd'],
    // Petite Ourse
    polaris: [2.530, 89.26, 1.98, 'Étoile polaire'], kochab: [14.845, 74.16, 2.08, 'Kochab'],
    pherkad: [15.345, 71.83, 3.05, 'Pherkad'], yildun: [17.537, 86.59, 4.35, 'Yildun'],
    epsumi: [16.766, 82.04, 4.21, ''], zetaumi: [15.734, 77.79, 4.32, ''], etaumi: [16.292, 75.76, 4.95, ''],
    // Cassiopée
    caph: [0.153, 59.15, 2.27, 'Caph'], schedar: [0.675, 56.54, 2.24, 'Schedar'],
    gammacas: [0.945, 60.72, 2.15, 'Navi'], ruchbah: [1.430, 60.24, 2.68, 'Ruchbah'],
    segin: [1.907, 63.67, 3.37, 'Segin'],
    // Cygne
    deneb: [20.690, 45.28, 1.25, 'Deneb'], sadr: [20.370, 40.26, 2.23, 'Sadr'],
    gienah: [20.770, 33.97, 2.48, 'Gienah'], deltacyg: [19.750, 45.13, 2.87, ''],
    albireo: [19.512, 27.96, 3.05, 'Albiréo'],
    // Lyre
    vega: [18.616, 38.78, 0.03, 'Véga'], sheliak: [18.835, 33.36, 3.52, 'Sheliak'],
    sulafat: [18.982, 32.69, 3.25, 'Sulafat'], zetalyr: [18.746, 37.61, 4.34, ''],
    deltalyr: [18.908, 36.90, 4.30, ''],
    // Aigle
    altair: [19.846, 8.87, 0.76, 'Altaïr'], tarazed: [19.771, 10.61, 2.72, 'Tarazed'],
    alshain: [19.922, 6.41, 3.71, 'Alshain'], zetaaql: [19.090, 13.86, 2.99, ''],
    lambdaaql: [19.104, -4.88, 3.43, ''], thetaaql: [20.188, -0.82, 3.24, ''],
    deltaaql: [19.425, 3.11, 3.36, ''],
    // Lion
    regulus: [10.139, 11.97, 1.35, 'Régulus'], denebola: [11.818, 14.57, 2.14, 'Dénébola'],
    algieba: [10.333, 19.84, 2.08, 'Algieba'], zosma: [11.235, 20.52, 2.56, 'Zosma'],
    chertan: [11.237, 15.43, 3.33, 'Chertan'], epsleo: [9.764, 23.77, 2.98, ''],
    adhafera: [10.278, 23.42, 3.43, 'Adhafera'], etaleo: [10.122, 16.76, 3.48, ''],
    muleo: [9.879, 26.01, 3.88, ''],
    // Scorpion
    antares: [16.490, -26.43, 0.96, 'Antarès'], graffias: [16.091, -19.81, 2.62, 'Graffias'],
    dschubba: [16.006, -22.62, 2.29, 'Dschubba'], pisco: [15.981, -26.11, 2.89, ''],
    sigmasco: [16.353, -25.59, 2.89, ''], tausco: [16.598, -28.22, 2.82, ''],
    epssco: [16.836, -34.29, 2.29, ''], musco: [16.864, -38.05, 3.00, ''],
    zetasco: [16.910, -42.36, 3.62, ''], etasco: [17.203, -43.24, 3.33, ''],
    sargas: [17.622, -43.00, 1.86, 'Sargas'], iotasco: [17.793, -40.13, 2.99, ''],
    kappasco: [17.708, -39.03, 2.39, ''], shaula: [17.560, -37.10, 1.62, 'Shaula'],
    lesath: [17.513, -37.30, 2.70, 'Lesath'],
    // Gémeaux
    castor: [7.577, 31.89, 1.58, 'Castor'], pollux: [7.755, 28.03, 1.14, 'Pollux'],
    alhena: [6.629, 16.40, 1.93, 'Alhena'], mebsuta: [6.732, 25.13, 2.98, 'Mebsuta'],
    tejat: [6.383, 22.51, 2.87, 'Tejat'], wasat: [7.335, 21.98, 3.53, 'Wasat'],
    mekbuda: [7.068, 20.57, 3.79, 'Mekbuda'], propus: [6.248, 22.51, 3.28, 'Propus'],
    // Taureau
    aldebaran: [4.599, 16.51, 0.86, 'Aldébaran'], elnath: [5.438, 28.61, 1.65, 'Elnath'],
    zetatau: [5.627, 21.14, 3.00, ''], ain: [4.477, 19.18, 3.53, 'Aïn'],
    theta2tau: [4.478, 15.87, 3.40, ''], gammatau: [4.330, 15.63, 3.65, ''],
    deltatau: [4.382, 17.54, 3.76, ''], lambdatau: [4.011, 12.49, 3.47, ''],
    alcyone: [3.791, 24.11, 2.87, 'Pléiades'],
    // Croix du Sud
    acrux: [12.443, -63.10, 0.76, 'Acrux'], mimosa: [12.795, -59.69, 1.25, 'Mimosa'],
    gacrux: [12.519, -57.11, 1.63, 'Gacrux'], deltacru: [12.252, -58.75, 2.79, ''],
    // Grand Chien
    sirius: [6.752, -16.72, -1.46, 'Sirius'], mirzam: [6.378, -17.96, 1.98, 'Mirzam'],
    adhara: [6.977, -28.97, 1.50, 'Adhara'], wezen: [7.140, -26.39, 1.83, 'Wezen'],
    aludra: [7.402, -29.30, 2.45, 'Aludra'], furud: [6.338, -30.06, 3.02, 'Furud'],
    muliphein: [7.063, -15.63, 4.12, ''], omi2cma: [7.050, -23.83, 3.02, ''],
    // Bouvier
    arcturus: [14.261, 19.18, -0.05, 'Arcturus'], izar: [14.750, 27.07, 2.37, 'Izar'],
    muphrid: [13.911, 18.40, 2.68, 'Muphrid'], seginus: [14.535, 38.31, 3.03, 'Seginus'],
    nekkar: [15.032, 40.39, 3.49, 'Nekkar'], deltaboo: [15.258, 33.31, 3.47, ''],
    rhoboo: [14.531, 30.37, 3.58, ''],
    // Pégase et Andromède
    markab: [23.079, 15.21, 2.48, 'Markab'], scheat: [23.063, 28.08, 2.42, 'Scheat'],
    algenib: [0.220, 15.18, 2.83, 'Algenib'], alpheratz: [0.140, 29.09, 2.06, 'Alphératz'],
    enif: [21.736, 9.88, 2.38, 'Enif'], homam: [22.691, 10.83, 3.40, 'Homam'],
    biham: [22.170, 6.20, 3.53, 'Biham'],
    mirach: [1.162, 35.62, 2.05, 'Mirach'], almach: [2.065, 42.33, 2.10, 'Almach'],
    deltaand: [0.655, 30.86, 3.27, ''],
    // Cocher
    capella: [5.278, 46.00, 0.08, 'Capella'], menkalinan: [5.992, 44.95, 1.90, 'Menkalinan'],
    thetaaur: [5.995, 37.21, 2.62, ''], hassaleh: [4.950, 33.17, 2.69, 'Hassaleh'],
    almaaz: [5.033, 43.82, 2.99, 'Almaaz'],
    // Persée
    mirfak: [3.405, 49.86, 1.79, 'Mirfak'], algol: [3.136, 40.96, 2.12, 'Algol'],
    deltaper: [3.715, 47.79, 3.01, ''], epsper: [3.964, 40.01, 2.89, ''],
    gammaper: [3.080, 53.51, 2.93, ''], zetaper: [3.902, 31.88, 2.85, ''],
    // Petit Chien
    procyon: [7.655, 5.22, 0.34, 'Procyon'], gomeisa: [7.453, 8.29, 2.89, 'Gomeisa'],
    // Vierge
    spica: [13.420, -11.16, 0.97, 'Spica'], porrima: [12.694, -1.45, 2.74, 'Porrima'],
    vindemiatrix: [13.036, 10.96, 2.83, 'Vindemiatrix'], zavijava: [11.845, 1.76, 3.61, 'Zavijava'],
    deltavir: [12.927, 3.40, 3.38, ''], heze: [13.578, -0.60, 3.38, 'Heze'],
    // Sagittaire (la « théière »)
    kausaus: [18.403, -34.38, 1.85, 'Kaus Australis'], kausmed: [18.350, -29.83, 2.70, 'Kaus Media'],
    kausbor: [18.466, -25.42, 2.81, 'Kaus Borealis'], nunki: [18.921, -26.30, 2.05, 'Nunki'],
    ascella: [19.043, -29.88, 2.60, 'Ascella'], tausgr: [19.116, -27.67, 3.32, ''],
    phisgr: [18.761, -26.99, 3.17, ''], alnasl: [18.097, -30.42, 2.99, 'Alnasl'],
    // Couronne boréale
    alphecca: [15.578, 26.71, 2.23, 'Alphecca'], betacrb: [15.464, 29.11, 3.66, ''],
    thetacrb: [15.549, 31.36, 4.14, ''], gammacrb: [15.712, 26.30, 3.81, ''],
    deltacrb: [15.826, 26.07, 4.59, ''], epscrb: [15.960, 26.88, 4.15, ''],
    // Hercule (la « clé de voûte »)
    zetaher: [16.688, 31.60, 2.81, ''], etaher: [16.714, 38.92, 3.48, ''],
    piher: [17.251, 36.81, 3.16, ''], epsher: [17.005, 30.93, 3.92, ''],
    // Étoiles brillantes isolées
    canopus: [6.399, -52.70, -0.74, 'Canopus'], achernar: [1.629, -57.24, 0.46, 'Achernar'],
    fomalhaut: [22.961, -29.62, 1.16, 'Fomalhaut'], rigilkent: [14.660, -60.83, -0.27, 'Alpha du Centaure'],
    hadar: [14.064, -60.37, 0.61, 'Hadar'], hamal: [2.120, 23.46, 2.00, 'Hamal'],
    alphard: [9.460, -8.66, 1.98, 'Alphard'], rasalhague: [17.582, 12.56, 2.07, 'Rasalhague'],
    mira: [2.322, -2.98, 3.0, 'Mira'], diphda: [0.727, -17.99, 2.04, 'Diphda'],
    menkar: [3.038, 4.09, 2.54, 'Menkar']
  };

  var C = [
    {
      id: 'orion', nom: 'Orion', latin: 'Orion', saison: 'Hiver', hemi: 'Les deux',
      lignes: [['meissa', 'betelgeuse'], ['meissa', 'bellatrix'], ['betelgeuse', 'alnitak'], ['bellatrix', 'mintaka'],
        ['mintaka', 'alnilam'], ['alnilam', 'alnitak'], ['alnitak', 'saiph'], ['mintaka', 'rigel'], ['betelgeuse', 'bellatrix']],
      mythe: "Orion était un chasseur géant d'une force immense. Il se vanta de pouvoir tuer tous les animaux de la Terre. Gaïa, la Terre, envoya alors un scorpion qui le piqua au talon. Les dieux placèrent les deux ennemis aux deux bouts du ciel : quand le Scorpion se lève, Orion se couche.",
      faits: ["Les trois étoiles alignées forment le célèbre « Baudrier d'Orion ».", "Bételgeuse est une supergéante rouge si grande qu'elle engloutirait l'orbite de Mars.", "Sous le baudrier se cache la nébuleuse d'Orion (M42), une pouponnière d'étoiles visible à l'œil nu."],
      astuce: "Cherche trois étoiles brillantes parfaitement alignées : c'est le baudrier. Prolonge-le vers la gauche et tu tombes sur Sirius."
    },
    {
      id: 'grandeourse', nom: 'Grande Ourse', latin: 'Ursa Major', saison: 'Toute l\'année (nord)', hemi: 'Nord',
      lignes: [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']],
      mythe: "La nymphe Callisto fut aimée de Zeus. Héra, jalouse, la transforma en ourse. Des années plus tard, son fils Arcas faillit la tuer à la chasse ; Zeus les sauva en les plaçant dans le ciel : Callisto devint la Grande Ourse et Arcas la Petite Ourse.",
      faits: ["Les sept étoiles principales forment la « Grande Casserole ».", "Mizar a une petite compagne, Alcor : la voir était un test de vue chez les soldats arabes.", "Dans le monde arabe, ces étoiles s'appellent « Banat Na'ach »."],
      astuce: "Prolonge cinq fois la distance entre Merak et Dubhe (le bord de la casserole) : tu arrives sur l'Étoile polaire."
    },
    {
      id: 'petiteourse', nom: 'Petite Ourse', latin: 'Ursa Minor', saison: 'Toute l\'année (nord)', hemi: 'Nord',
      lignes: [['polaris', 'yildun'], ['yildun', 'epsumi'], ['epsumi', 'zetaumi'], ['zetaumi', 'kochab'], ['kochab', 'pherkad'], ['pherkad', 'etaumi'], ['etaumi', 'zetaumi']],
      mythe: "Arcas, fils de Callisto, fut placé dans le ciel à côté de sa mère. Sa longue queue serait due à Zeus, qui l'aurait fait tournoyer par la queue avant de le lancer parmi les étoiles !",
      faits: ["L'Étoile polaire est presque exactement au-dessus du pôle Nord : elle ne bouge (presque) pas pendant la nuit.", "Sa hauteur au-dessus de l'horizon est égale à ta latitude.", "Ce n'est pas l'étoile la plus brillante du ciel : elle n'est que 48ᵉ !"],
      astuce: "Trouve d'abord la Grande Ourse, puis suis les deux étoiles du bord de la casserole."
    },
    {
      id: 'cassiopee', nom: 'Cassiopée', latin: 'Cassiopeia', saison: 'Automne', hemi: 'Nord',
      lignes: [['caph', 'schedar'], ['schedar', 'gammacas'], ['gammacas', 'ruchbah'], ['ruchbah', 'segin']],
      mythe: "La reine Cassiopée se vantait d'être plus belle que les nymphes de la mer. Poséidon, furieux, la condamna à tourner autour du pôle, assise sur son trône, passant la moitié de l'année la tête en bas.",
      faits: ["Elle dessine un grand « W » (ou un « M » selon la saison).", "Elle se trouve de l'autre côté de l'Étoile polaire par rapport à la Grande Ourse.", "En 1572, Tycho Brahe y observa une supernova qui prouva que le ciel n'était pas immuable."],
      astuce: "Quand la Grande Ourse est basse, Cassiopée est haute, et inversement."
    },
    {
      id: 'cygne', nom: 'Cygne', latin: 'Cygnus', saison: 'Été', hemi: 'Nord',
      lignes: [['deneb', 'sadr'], ['sadr', 'albireo'], ['deltacyg', 'sadr'], ['sadr', 'gienah']],
      mythe: "Zeus se transforma en cygne pour séduire la reine Léda. Une autre légende raconte qu'Orphée, le musicien, fut changé en cygne et placé près de sa lyre.",
      faits: ["On l'appelle aussi la « Croix du Nord ».", "Deneb est des centaines de fois plus lointaine que Véga, mais elle brille presque autant : c'est un monstre lumineux.", "Albiréo, la tête du cygne, est une magnifique étoile double jaune et bleue dans un petit télescope."],
      astuce: "Le Cygne vole le long de la Voie lactée, au sommet du Triangle d'été."
    },
    {
      id: 'lyre', nom: 'Lyre', latin: 'Lyra', saison: 'Été', hemi: 'Nord',
      lignes: [['vega', 'zetalyr'], ['zetalyr', 'sheliak'], ['sheliak', 'sulafat'], ['sulafat', 'deltalyr'], ['deltalyr', 'zetalyr']],
      mythe: "C'est la lyre d'Orphée, dont la musique charmait les animaux, les arbres et même les pierres. À sa mort, les Muses obtinrent de Zeus qu'elle soit placée parmi les étoiles.",
      faits: ["Véga est la 5ᵉ étoile la plus brillante du ciel.", "Dans environ 12 000 ans, à cause de la précession, Véga deviendra l'étoile polaire.", "En Asie, Véga est la tisserande Orihime, séparée de son amour Altaïr par la Voie lactée."],
      astuce: "Véga est l'étoile très brillante et blanc-bleu presque au zénith les nuits d'été."
    },
    {
      id: 'aigle', nom: 'Aigle', latin: 'Aquila', saison: 'Été', hemi: 'Les deux',
      lignes: [['tarazed', 'altair'], ['altair', 'alshain'], ['altair', 'deltaaql'], ['deltaaql', 'lambdaaql'], ['deltaaql', 'zetaaql'], ['alshain', 'thetaaql']],
      mythe: "L'aigle portait les foudres de Zeus. C'est aussi lui qui enleva le jeune Ganymède pour en faire l'échanson des dieux sur l'Olympe.",
      faits: ["Le nom Altaïr vient de l'arabe « an-nasr aṭ-ṭā'ir », « l'aigle qui vole ».", "Altaïr tourne sur elle-même en 9 heures seulement : elle est aplatie comme un ballon de rugby.", "Avec Véga et Deneb, elle forme le Triangle d'été."],
      astuce: "Altaïr est encadrée par deux étoiles plus faibles, comme une perle entre deux autres."
    },
    {
      id: 'lion', nom: 'Lion', latin: 'Leo', saison: 'Printemps', hemi: 'Les deux',
      lignes: [['regulus', 'etaleo'], ['etaleo', 'algieba'], ['algieba', 'adhafera'], ['adhafera', 'muleo'], ['muleo', 'epsleo'],
        ['algieba', 'zosma'], ['zosma', 'denebola'], ['denebola', 'chertan'], ['chertan', 'regulus'], ['zosma', 'chertan']],
      mythe: "Le lion de Némée avait une peau que nulle arme ne pouvait percer. Héraclès l'étouffa à mains nues : ce fut le premier de ses douze travaux.",
      faits: ["La tête du lion forme une « faucille » à l'envers, comme un point d'interrogation.", "Régulus signifie « petit roi ».", "Chaque année vers le 17 novembre, la pluie d'étoiles filantes des Léonides semble venir de cette constellation."],
      astuce: "Le Lion est sous la Grande Ourse : les étoiles de la casserole « fuient » vers lui quand on suit le fond."
    },
    {
      id: 'scorpion', nom: 'Scorpion', latin: 'Scorpius', saison: 'Été', hemi: 'Sud',
      lignes: [['graffias', 'dschubba'], ['dschubba', 'pisco'], ['dschubba', 'sigmasco'], ['sigmasco', 'antares'], ['antares', 'tausco'], ['tausco', 'epssco'],
        ['epssco', 'musco'], ['musco', 'zetasco'], ['zetasco', 'etasco'], ['etasco', 'sargas'], ['sargas', 'iotasco'], ['iotasco', 'kappasco'], ['kappasco', 'shaula'], ['shaula', 'lesath']],
      mythe: "C'est le scorpion envoyé par Gaïa pour punir l'orgueil d'Orion. Il est placé à l'opposé du chasseur : les deux ne sont jamais visibles en même temps.",
      faits: ["Antarès signifie « rivale d'Arès » (Mars), à cause de sa couleur rouge.", "Antarès est environ 700 fois plus large que le Soleil.", "Depuis le Maroc ou le sud de l'Europe, on voit très bien sa queue recourbée en été."],
      astuce: "Regarde au sud, bas sur l'horizon, en juillet : cherche une étoile rouge entourée d'une ligne courbée."
    },
    {
      id: 'gemeaux', nom: 'Gémeaux', latin: 'Gemini', saison: 'Hiver', hemi: 'Les deux',
      lignes: [['castor', 'mebsuta'], ['mebsuta', 'tejat'], ['tejat', 'propus'], ['pollux', 'wasat'], ['wasat', 'mekbuda'], ['mekbuda', 'alhena'], ['castor', 'pollux']],
      mythe: "Castor et Pollux étaient jumeaux mais Pollux était immortel, fils de Zeus. Quand Castor mourut, Pollux supplia son père de partager son immortalité. Zeus les réunit pour toujours dans le ciel.",
      faits: ["Castor est en réalité un système de six étoiles !", "Pollux possède une planète géante, découverte en 2006.", "La pluie d'étoiles filantes des Géminides, mi-décembre, est l'une des plus belles de l'année."],
      astuce: "Deux étoiles brillantes côte à côte au-dessus d'Orion : ce sont les têtes des jumeaux."
    },
    {
      id: 'taureau', nom: 'Taureau', latin: 'Taurus', saison: 'Hiver', hemi: 'Les deux',
      lignes: [['elnath', 'ain'], ['ain', 'deltatau'], ['deltatau', 'gammatau'], ['gammatau', 'theta2tau'], ['theta2tau', 'aldebaran'], ['aldebaran', 'zetatau'], ['gammatau', 'lambdatau']],
      mythe: "Zeus se changea en magnifique taureau blanc pour enlever la princesse Europe et l'emmener jusqu'en Crète. Le continent européen porte son nom.",
      faits: ["Aldébaran, l'œil rouge du taureau, vient de l'arabe « ad-dabarān », « celle qui suit » (les Pléiades).", "Les Pléiades sont un amas d'étoiles jeunes : on en voit 6 ou 7 à l'œil nu, mais il y en a plus de 1 000.", "Au Maroc, les Pléiades s'appellent « Thurayya » et annonçaient les saisons agricoles."],
      astuce: "Suis le baudrier d'Orion vers la droite : tu arrives sur Aldébaran, puis sur le petit groupe des Pléiades."
    },
    {
      id: 'croixdusud', nom: 'Croix du Sud', latin: 'Crux', saison: 'Printemps (sud)', hemi: 'Sud',
      lignes: [['acrux', 'gacrux'], ['mimosa', 'deltacru']],
      mythe: "Inconnue des Grecs comme constellation, elle guidait les navigateurs de l'hémisphère sud. Pour les Aborigènes d'Australie, elle fait partie de « l'Émeu dans le ciel ».",
      faits: ["C'est la plus petite des 88 constellations.", "Elle figure sur les drapeaux de l'Australie, de la Nouvelle-Zélande, du Brésil, de Samoa et de Papouasie.", "Le grand axe de la croix pointe vers le pôle Sud céleste."],
      astuce: "Invisible depuis la France. Depuis le sud du Maroc, elle frôle l'horizon sud au printemps."
    },
    {
      id: 'grandchien', nom: 'Grand Chien', latin: 'Canis Major', saison: 'Hiver', hemi: 'Les deux',
      lignes: [['mirzam', 'sirius'], ['sirius', 'muliphein'], ['sirius', 'omi2cma'], ['omi2cma', 'wezen'], ['wezen', 'aludra'], ['wezen', 'adhara'], ['adhara', 'furud']],
      mythe: "C'est Laelaps, le chien si rapide qu'aucune proie ne pouvait lui échapper. Il suit son maître Orion à travers le ciel.",
      faits: ["Sirius est l'étoile la plus brillante du ciel nocturne.", "Elle n'est qu'à 8,6 années-lumière : c'est une de nos plus proches voisines.", "Dans l'Égypte antique, son retour à l'aube annonçait la crue du Nil."],
      astuce: "Impossible de la rater : Sirius scintille de toutes les couleurs, basse au sud-est les soirs d'hiver."
    },
    {
      id: 'bouvier', nom: 'Bouvier', latin: 'Boötes', saison: 'Printemps', hemi: 'Nord',
      lignes: [['arcturus', 'izar'], ['izar', 'deltaboo'], ['deltaboo', 'nekkar'], ['nekkar', 'seginus'], ['seginus', 'rhoboo'], ['rhoboo', 'arcturus'], ['arcturus', 'muphrid']],
      mythe: "Le Bouvier conduit ses bœufs autour du pôle, ou garde la Grande Ourse : Arcturus signifie « le gardien de l'ourse ».",
      faits: ["Arcturus est l'étoile la plus brillante de l'hémisphère nord céleste.", "C'est une géante orange qui file à travers la galaxie à 122 km/s.", "En 1933, sa lumière servit à allumer l'exposition universelle de Chicago."],
      astuce: "Suis la courbe du manche de la Grande Casserole : « arc vers Arcturus »."
    },
    {
      id: 'pegase', nom: 'Pégase', latin: 'Pegasus', saison: 'Automne', hemi: 'Les deux',
      lignes: [['markab', 'scheat'], ['scheat', 'alpheratz'], ['alpheratz', 'algenib'], ['algenib', 'markab'], ['markab', 'homam'], ['homam', 'biham'], ['biham', 'enif']],
      mythe: "Le cheval ailé naquit du sang de Méduse quand Persée lui trancha la tête. Le héros Bellérophon le chevaucha pour vaincre la Chimère.",
      faits: ["Son corps forme le « Grand Carré de Pégase ».", "Alphératz, un coin du carré, appartient en réalité à Andromède.", "En 1995, la première planète autour d'une étoile semblable au Soleil fut découverte dans Pégase (51 Pegasi b)."],
      astuce: "Cherche un grand carré d'étoiles moyennement brillantes, haut dans le ciel d'automne."
    },
    {
      id: 'andromede', nom: 'Andromède', latin: 'Andromeda', saison: 'Automne', hemi: 'Nord',
      lignes: [['alpheratz', 'deltaand'], ['deltaand', 'mirach'], ['mirach', 'almach']],
      mythe: "Fille de Cassiopée, la princesse Andromède fut enchaînée à un rocher pour être offerte à un monstre marin. Persée, revenant de son combat contre Méduse, la sauva.",
      faits: ["Elle abrite la galaxie d'Andromède (M31), l'objet le plus lointain visible à l'œil nu : 2,5 millions d'années-lumière !", "Andromède et notre Voie lactée vont se rencontrer dans environ 4,5 milliards d'années.", "Almach est une très belle étoile double orange et bleue."],
      astuce: "Depuis Mirach, remonte de deux petites étoiles vers le nord : la tache floue à côté, c'est la galaxie."
    },
    {
      id: 'cocher', nom: 'Cocher', latin: 'Auriga', saison: 'Hiver', hemi: 'Nord',
      lignes: [['capella', 'menkalinan'], ['menkalinan', 'thetaaur'], ['thetaaur', 'elnath'], ['elnath', 'hassaleh'], ['hassaleh', 'almaaz'], ['almaaz', 'capella']],
      mythe: "On y voit souvent Érichthonios, roi d'Athènes, qui inventa le char à quatre chevaux. Il porte sur son bras une chèvre et ses chevreaux.",
      faits: ["Capella signifie « petite chèvre » en latin.", "Capella est en fait formée de deux géantes jaunes très proches.", "Le Cocher partage son étoile Elnath avec le Taureau."],
      astuce: "Capella est la brillante étoile jaune presque au zénith les soirs d'hiver."
    },
    {
      id: 'persee', nom: 'Persée', latin: 'Perseus', saison: 'Automne', hemi: 'Nord',
      lignes: [['gammaper', 'mirfak'], ['mirfak', 'deltaper'], ['deltaper', 'epsper'], ['epsper', 'zetaper'], ['mirfak', 'algol']],
      mythe: "Le héros Persée trancha la tête de la Gorgone Méduse, dont le regard changeait en pierre. Dans le ciel, il la tient encore à la main : c'est l'étoile Algol.",
      faits: ["Algol, « la tête du démon » en arabe (ra's al-ghūl), baisse d'éclat toutes les 2,87 jours : une étoile compagne l'éclipse.", "Les Perséides, mi-août, sont la pluie d'étoiles filantes la plus célèbre.", "Persée contient le magnifique double amas, visible aux jumelles."],
      astuce: "Persée est entre Cassiopée et les Pléiades, le long de la Voie lactée."
    },
    {
      id: 'petitchien', nom: 'Petit Chien', latin: 'Canis Minor', saison: 'Hiver', hemi: 'Les deux',
      lignes: [['procyon', 'gomeisa']],
      mythe: "Le second chien d'Orion. Pour d'autres, c'est Maera, le chien fidèle d'Icarios, qui conduisit sa fille jusqu'à son corps.",
      faits: ["Procyon veut dire « avant le chien » : elle se lève juste avant Sirius.", "Elle forme le « Triangle d'hiver » avec Sirius et Bételgeuse.", "Comme Sirius, elle a une petite naine blanche pour compagne."],
      astuce: "Deux étoiles seulement : Procyon, brillante, et Gomeisa juste à côté."
    },
    {
      id: 'vierge', nom: 'Vierge', latin: 'Virgo', saison: 'Printemps', hemi: 'Les deux',
      lignes: [['zavijava', 'porrima'], ['porrima', 'deltavir'], ['deltavir', 'vindemiatrix'], ['porrima', 'spica'], ['deltavir', 'heze'], ['heze', 'spica']],
      mythe: "Elle représente souvent Déméter, déesse des moissons, ou sa fille Perséphone. Elle tient un épi de blé : c'est l'étoile Spica (« épi » en latin).",
      faits: ["C'est la plus grande constellation du zodiaque.", "Elle contient l'amas de la Vierge : plus de 1 300 galaxies.", "Vindemiatrix (« la vendangeuse ») annonçait le temps des vendanges."],
      astuce: "Suis l'arc vers Arcturus… puis « file droit vers Spica »."
    },
    {
      id: 'sagittaire', nom: 'Sagittaire', latin: 'Sagittarius', saison: 'Été', hemi: 'Sud',
      lignes: [['kausaus', 'kausmed'], ['kausmed', 'kausbor'], ['kausbor', 'phisgr'], ['phisgr', 'nunki'], ['nunki', 'tausgr'], ['tausgr', 'ascella'], ['ascella', 'kausaus'],
        ['kausmed', 'alnasl'], ['alnasl', 'kausaus'], ['phisgr', 'kausmed'], ['phisgr', 'ascella']],
      mythe: "Un centaure archer, parfois identifié au sage Chiron, qui pointe sa flèche vers le cœur du Scorpion.",
      faits: ["Ses étoiles principales dessinent une « théière ».", "C'est dans sa direction que se trouve le centre de notre galaxie et son trou noir géant, Sagittarius A*.", "La Voie lactée y est la plus dense : on dirait de la vapeur qui sort du bec de la théière."],
      astuce: "Juste à gauche de la queue du Scorpion, bas au sud en été."
    },
    {
      id: 'couronne', nom: 'Couronne boréale', latin: 'Corona Borealis', saison: 'Printemps', hemi: 'Nord',
      lignes: [['thetacrb', 'betacrb'], ['betacrb', 'alphecca'], ['alphecca', 'gammacrb'], ['gammacrb', 'deltacrb'], ['deltacrb', 'epscrb']],
      mythe: "La couronne de mariage offerte par Dionysos à Ariane, abandonnée par Thésée sur l'île de Naxos. Il la lança dans le ciel pour prouver son amour.",
      faits: ["Elle forme un joli demi-cercle de sept étoiles.", "Elle contient T Coronae Borealis, une étoile qui explose environ tous les 80 ans.", "Alphecca est aussi appelée « Gemma », la gemme."],
      astuce: "Entre Arcturus et Véga, cherche un petit arc d'étoiles en forme de fer à cheval."
    },
    {
      id: 'hercule', nom: 'Hercule', latin: 'Hercules', saison: 'Été', hemi: 'Nord',
      lignes: [['zetaher', 'etaher'], ['etaher', 'piher'], ['piher', 'epsher'], ['epsher', 'zetaher']],
      mythe: "Le plus célèbre des héros grecs, fils de Zeus, connu pour ses douze travaux. Dans le ciel, il pose le pied sur la tête du Dragon.",
      faits: ["Son centre est un quadrilatère appelé « la clé de voûte ».", "Il contient le grand amas globulaire M13 : environ 300 000 étoiles serrées en boule.", "En 1974, un message radio a été envoyé vers M13 depuis Arecibo."],
      astuce: "Entre Véga et la Couronne boréale, cherche un trapèze d'étoiles moyennes."
    }
  ];

  // Contour approximatif de la Voie lactée (latitude galactique 0)
  function milkyWay() {
    var pts = [];
    var raNGP = 192.85948 * Math.PI / 180, decNGP = 27.12825 * Math.PI / 180, lNCP = 122.93192;
    for (var l = 0; l <= 360; l += 3) {
      var b = 0, lr = (lNCP - l) * Math.PI / 180;
      var sinDec = Math.sin(decNGP) * Math.sin(b) + Math.cos(decNGP) * Math.cos(b) * Math.cos(lr);
      var dec = Math.asin(sinDec);
      var y = Math.cos(b) * Math.sin(lr);
      var x = Math.cos(decNGP) * Math.sin(b) - Math.sin(decNGP) * Math.cos(b) * Math.cos(lr);
      var ra = (Math.atan2(y, x) + raNGP) * 180 / Math.PI;
      ra = ((ra % 360) + 360) % 360;
      pts.push([ra / 15, dec * 180 / Math.PI, l]);
    }
    return pts;
  }

  global.Catalogue = { etoiles: S, constellations: C, voieLactee: milkyWay() };
})(typeof window !== 'undefined' ? window : globalThis);
