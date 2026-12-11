# Nuit Étoilée 🌙

Un guide du ciel en français, qui fonctionne entièrement dans le navigateur (aucun serveur, aucune base de données, aucune bibliothèque externe).

## Les pages

| Page | Ce qu'elle fait |
|---|---|
| `index.html` | Accueil : la Lune du jour, lever/coucher du Soleil et de la Lune, planètes visibles ce soir, compte à rebours de l'éclipse du 2 août 2027, prochains événements du ciel (phases, étoiles filantes, solstices, oppositions). |
| `carte.html` | Carte du ciel interactive pour ta ville et l'heure voulue : étoiles, constellations, planètes, Lune, Voie lactée. Zoom au doigt, mode accéléré, mode nuit rouge, bouton « Voir cette nuit ». |
| `constellations.html` | 23 constellations dessinées à partir des vraies positions des étoiles, avec leur légende, des anecdotes et une astuce pour les trouver. |
| `systeme-solaire.html` | Les planètes à leur vraie place, machine à voyager dans le temps (1800-2150), fiches des planètes, ton âge et ton poids sur chaque planète. |
| `lune.html` | Phase du jour, calendrier lunaire, 12 prochaines pleines lunes (super-lunes), schéma des phases, estimation du premier croissant après chaque nouvelle lune. |
| `quiz.html` | 32 questions, 10 par partie, avec explications et record enregistré. |

Le site s'installe sur l'écran d'accueil du téléphone et marche hors connexion après une première visite.

## Précision

Les positions sont calculées avec des formules simplifiées (Jean Meeus, éléments orbitaux du JPL). Vérifié contre des dates connues : phases de la Lune à 1-3 minutes près, oppositions de Mars, Jupiter et Saturne au bon jour, lever et coucher du Soleil à la minute près. C'est largement suffisant pour l'observation à l'œil nu. L'estimation du premier croissant est indicative : seule l'annonce officielle compte.

## Mettre le site en ligne (Cloudflare Pages)

1. Va sur dash.cloudflare.com → **Workers & Pages** → **Créer** → **Pages** → **Charger des fichiers**.
2. Glisse le dossier `nuit-etoilee` entier.
3. Clique sur **Déployer** : le site est en ligne sur une adresse `….pages.dev`.

Pour tester sur ton ordinateur : `python3 -m http.server` dans ce dossier, puis ouvre http://localhost:8000.

## Organisation du code

- `js/astro.js` : moteur de calcul (Soleil, Lune, planètes, lever/coucher, phases).
- `js/stars.js` : catalogue de 162 étoiles, 23 constellations et leurs textes.
- `js/commun.js` : menu, pied de page, fond étoilé animé, dessin de la Lune.
- un fichier JS par page ; `css/style.css` pour tout le style ; `sw.js` pour le hors-connexion.
