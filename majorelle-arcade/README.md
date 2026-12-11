# Majorelle Arcade

Une salle de mini-jeux aux couleurs du Maroc. Ça marche sur téléphone et sur ordinateur. Il n'y a rien à installer.

## Les 5 jeux

| Jeu | Genre | Comment jouer |
|---|---|---|
| **Dune Dash** | Course infinie | Touche l'écran pour sauter (deux fois pour un double saut). Évite les cactus et ramasse les dattes. |
| **Zellige** | Casse-tête | Fais tourner les carreaux pour amener l'eau partout. Il y a des niveaux et un **défi du jour**. |
| **Lanternes** | Réflexes | Touche vite les lanternes allumées. Ne touche pas les pétards. |
| **Orbite** | Adresse | Une seule touche pour changer d'anneau. Évite les météores et attrape les étoiles. |
| **Mémoire du souk** | Mémoire | Retrouve les paires d'objets du souk. Il y a 3 niveaux de difficulté. |

Ton pseudo, ton niveau, tes records, tes 12 badges et ta série de défis sont gardés sur ton appareil (localStorage).

## Mettre le site en ligne (Cloudflare Pages)

1. Sur Cloudflare, va dans **Workers & Pages**, puis **Create**, puis **Pages**, puis **Upload assets**.
2. Glisse le dossier `majorelle-arcade` entier.
3. Clique sur **Deploy**. Ton site est en ligne.

Tu peux aussi relier le dépôt GitHub. Dans ce cas, mets le dossier de sortie à `majorelle-arcade` et laisse la commande de build vide.

## Fichiers

- `index.html` et `js/accueil.js` : la page d'accueil (jeux, profil, badges, défi du jour).
- `js/arcade.js` : le cœur commun (profil, XP, badges, sons, écrans de jeu).
- `css/arcade.css` : le style.
- `jeux/` : une page HTML et un fichier JS par jeu.
