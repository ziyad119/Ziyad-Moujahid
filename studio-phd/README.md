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

## Version 2 — nouveautés

- **Robot vocal** : messages vocaux (maintenir le micro), conversation vocale en direct, réponses lues à voix haute, français / arabe / espagnol / anglais et d'autres langues. Il peut modifier **tout** le montage (clips, textes, couleurs, musique, format…).
- **Montage manuel complet** : timeline avec règle, glisser pour réordonner, tirer pour couper, diviser, dupliquer, vitesse, rotation, miroir, recadrage, zoom, textes animés, logo, annuler / rétablir, raccourcis clavier.
- **Comptes** : inscription manuelle, Google, Apple, mot de passe oublié, sauvegarde des vidéos et des projets, suppression du compte.
- **Paramètres** : 12 sections (général, montage, auto-montage, robot, audio, export, compte, stockage, raccourcis, serveur, remarques, à propos), thème clair / sombre.
- **Export avec attente** : la vidéo se prépare (chargement, rendu, finalisation) et n'est donnée que quand elle est prête.
- **Essaim** : Standard 100 000 ou Max 1 000 000 micro-agents (vrais calculs, compteur honnête).

### Connecteurs / secrets à brancher (voir `wrangler.toml`)
Cloudflare D1 (`DB`), R2 (`MEDIA`), Workers AI (`AI`) ; secrets : `ANTHROPIC_API_KEY`, `GOOGLE_CLIENT_ID/SECRET`, `APPLE_*`, `RESEND_API_KEY` + `MAIL_FROM`, `ADMIN_TOKEN`.

## Version 3 (nuit du 11 décembre)

- **8 modèles en un clic** : TikTok, Vlog, Cinéma, Mariage, Pub produit, Voyage, Sport, Souvenirs (format, couleurs, musique, rythme, transitions, titres).
- **7 nouvelles transitions** : poussée, poussée vers le haut, panoramique filé, passage au noir, cercle, rideau, glitch.
- **5 nouveaux styles de couleur** : Pellicule, Nuit urbaine, Désert doré, Doux & lumineux, Dramatique.
- **Effets** : fuites de lumière animées, pulsation sur le rythme, barre de progression façon Shorts.
- **Son** : la musique baisse toute seule quand ta vidéo parle ; bruitages « whoosh » sur les transitions ; cymbales et roulements dans la musique.
- **Sous-titres automatiques par IA** (Whisper) : onglet Textes ou demande au robot « sous-titres automatiques ».
- **Textes** : animations Rebond, Mot par mot, Flottant ; titres TikTok, Minimal, Karaoké.
- **Auto-montage plus malin** : plusieurs meilleurs moments tirés d'une longue vidéo, transitions choisies selon l'image.
- Le robot connaît tout ça (« modèle mariage », « mets des fuites de lumière »…).

## Salle de montage en direct

Quand tu lances l'auto-montage, tu vois le robot travailler comme un monteur professionnel, en 8 étapes :
dérushage → sélection des meilleurs passages → bout-à-bout sur la timeline → rythme et coupes sur le tempo → étalonnage (volet avant / après) → mixage son → habillage (titres) → contrôle qualité, puis le film se lance.
Bouton « Passer » pour aller directement au résultat ; option dans Paramètres → Auto-montage → « Montage en direct ».

## Éléments de montage ajoutés

- **Le montage démarre tout seul** quand tu poses une vidéo ou une photo (option dans Paramètres), et tu le regardes se faire en direct.
- **12 effets par clip** : noir & blanc, sépia, couleurs pop, rêve (lueur), VHS rétro, miroir, pixels, flou, négatif, caméra thermique, secousse.
- **Zoom lent** sur les vidéos, **arrêt sur image**, **voix off** enregistrée au micro (la musique baisse sous ta voix).
- **Autocollants** (emoji animés) et **bandeau titre** façon reportage.

## Le réalisateur (montage professionnel automatique)

L'auto-montage ne se contente plus de poser les vidéos : il **réalise un film**.
- Repère les meilleurs moments de chaque rush (une image toutes les ~1,2 s analysée).
- Construit une **structure musicale** : intro → montée → climax → final, en mesures de 4 temps.
- Découpe chaque rush en **plusieurs plans**, entrecroisés dans l'ordre de l'histoire (montage parallèle), sans jamais répéter les mêmes images.
- **Accroche** au début (le meilleur moment en teaser), **coupes sèches sur le temps fort**, **ralentis** sur les moments forts, **recadrages serrés** (« punch-in ») comme un 2e angle de caméra, zoom pulsé au climax.
- La **musique suit l'énergie** : intro douce, batterie à la montée, charleston rapide et sous-basse au climax, montée (riser) + impact au début du climax.
- Les modèles (TikTok, Mariage…) changent le rythme, et cliquer un modèle **remonte le film** instantanément.
- **Ta propre musique** : le site détecte son tempo (au centième de BPM) et son premier temps, puis recale toutes les coupes du film dessus.
- Analyse plus fiable sur iPhone (vidéos « réveillées » avant l'analyse).
- **Recadrage intelligent** : en vertical (TikTok, Reels), le cadre suit le sujet (détails et mouvement) au lieu de couper bêtement au centre.
- **Rampes de vitesse** : ralenti progressif au cœur des plans les plus animés (vitesse normale → ralenti → normale), comme dans les films d'action.
- **Mixage et mastering** : compresseur + limiteur sur le bus master, musique masterisée à -1 dB crête ; le film sort au niveau sonore des plateformes (≈ -14 dB moyen), sans saturation. La musique ne baisse plus à cause du simple bruit ambiant des vidéos, seulement sous les voix (clips à volume ≥ 90 %, voix off).
