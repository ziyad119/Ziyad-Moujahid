# 🎬 Studio PHD : montage vidéo automatique

![Aperçu](apercu.png)

Un site web **installable** (comme une vraie application) qui fait le montage de tes vidéos tout seul, avec un rendu de grande qualité.

## Ce que fait le site

| | |
|---|---|
| ✨ **Auto-montage PHD** | **100 000 micro-agents** d'analyse travaillent en même temps, répartis sur tous les cœurs de ton processeur. Ils regardent chaque image (lumière, contraste, couleurs, netteté, mouvement) pour choisir **les meilleurs passages**, **corriger l'image** et **caler les coupes sur le rythme de la musique**. |
| 🎨 **Étalonnage** | 7 styles (Naturel, Cinéma avec bandes noires et orange & bleu, Vif, Été chaud, Hiver froid, Vintage, Noir & blanc), plus des réglages de luminosité, contraste, couleurs, chaleur, vignette et grain film. |
| 🔀 **Transitions** | Fondu, glissement, zoom, flash, volet, flou ou coupe sèche. |
| 🔤 **Textes** | Titre d'ouverture animé, sous-titre, texte de fin, et un sous-titre par clip. |
| 🎵 **Musique** | Une musique originale générée par le site (sans droits d'auteur), calée sur le tempo, ou ta propre musique. |
| 📐 **Formats** | 16:9 (YouTube), 9:16 (TikTok, Reels, Shorts), 1:1 (Instagram) en 720p, 1080p ou 1440p. |
| ⤓ **Export** | MP4 (ou WebM selon le navigateur), environ 16 Mb/s en 1080p, avec le son. |
| 🖼️ **Galerie offerte** | 6 vidéos et 6 photos créées par le site, à ajouter au montage ou à télécharger (vidéos en 1080p, photos en 4K). |
| 🤖 **Robot** | On peut lui parler de tout. Une remarque (« trop sombre », « format TikTok », « titre : Mes vacances », « plus rapide », « noir et blanc », « sans musique »…) est **appliquée tout de suite** sur la vidéo et **notée** dans l'onglet Remarques. |
| 📲 **Installable** | Bouton « Installer l'app » (Chrome, Edge, Android ; sur iPhone : Partager → « Sur l'écran d'accueil »). Une fois installée, l'app marche même sans Internet. |

Tes vidéos **ne quittent jamais ton appareil** : tout le montage se fait dans le navigateur.

## Mettre le site en ligne (Cloudflare Pages, gratuit)

```bash
cd studio-phd
npx wrangler pages deploy . --project-name studio-phd
```

- **Robot qui parle de tout** : l'IA de Cloudflare (Workers AI) est déjà branchée dans `wrangler.toml` (`[ai] binding = "AI"`). Sans elle, le robot marche quand même en mode hors-ligne (il applique les remarques, calcule, raconte des blagues…).
- **Garder les remarques de tous les visiteurs** (optionnel) :
  1. `npx wrangler kv namespace create FEEDBACK`, puis mettre l'id dans `wrangler.toml`.
  2. `npx wrangler pages secret put ADMIN_TOKEN` (au moins 16 caractères).
  3. Onglet **Remarques → Espace propriétaire** : coller le jeton pour lire toutes les remarques.

## Essayer sur ton ordinateur

```bash
cd studio-phd
python3 -m http.server 8080
# puis ouvre http://localhost:8080
```

## Fichiers

- `index.html`, `css/style.css` : la page.
- `js/engine.js` : le moteur (lecture, transitions, étalonnage, textes, son, export).
- `js/swarm.js` : l'essaim des 100 000 micro-agents (Web Workers).
- `js/music.js` : la musique générée.
- `js/scenes.js` : les vidéos et photos de la galerie.
- `js/chat.js` : le robot. `js/app.js` : l'interface.
- `functions/api/chat.js` et `functions/api/feedback.js` : le serveur (IA et remarques).
- `manifest.webmanifest`, `sw.js`, `icons/` : l'installation comme une application.
- `_headers` : les protections de sécurité.
