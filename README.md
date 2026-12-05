# Ziyad Moujahid — Studio digital

Site vitrine statique (HTML/CSS/JS, sans dépendance ni build).

## Structure
- `index.html` — page unique : accueil, services, méthode, estimateur, FAQ, contact
- `assets/style.css` — styles (responsive, accessibilité, `prefers-reduced-motion`)
- `assets/main.js` — menu mobile, animations, estimateur, formulaire
- `netlify.toml` — configuration Netlify (en-têtes de sécurité)

## À personnaliser
- **Plausible** : `data-domain` dans `index.html` = domaine déclaré dans Plausible.
- **Formulaire** : sur Netlify, il fonctionne tout seul (Netlify Forms). Ailleurs (GitHub Pages), renseigner `CONTACT_EMAIL` dans `assets/main.js`.

## Voir en local
Ouvrir `index.html` dans un navigateur.
