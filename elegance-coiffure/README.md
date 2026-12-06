# Elegance Coiffure — Site vitrine & réservation en ligne

Site one-page premium pour **Elegance Coiffure (Chez Simo)**, coloriste & visagiste à Tanger.
Réalisé par **WEBZIYA**. HTML/CSS/JS pur, aucune dépendance, aucune étape de build.

## Contenu
| Fichier | Rôle |
|---|---|
| `index.html` | Le site (FR / العربية avec bascule RTL) |
| `admin.html` | Espace gérant : liste des demandes, confirmer / annuler, réponse WhatsApp pré-remplie, export CSV (PIN démo : `2026`) |
| `js/data.js` | **Prestations, prix, durées, horaires, numéro WhatsApp — tout se modifie ici** |
| `js/i18n.js` | Textes français et arabes |
| `js/main.js` | Animations, nuancier, galerie, assistant de réservation |
| `css/style.css` | Design system |
| `assets/img/` | Photos du salon (issues de la fiche Google du salon) |

## Fonctionnalités
- Loader animé, titre révélé ligne par ligne, mèches dorées génératives (canvas) qui réagissent à la souris
- Statut « Ouvert maintenant » en temps réel
- Carte des prestations par catégories avec ajout direct à la réservation
- **Nuancier interactif** : base actuelle + résultat souhaité → technique, nombre de séances, durée, budget
- Galerie filtrable + lightbox (clavier ← →, Échap)
- **Réservation en 4 étapes** : prestations → jour & créneau → coordonnées → récapitulatif, durée et prix calculés en direct
- Bilingue FR / AR (RTL complet), responsive mobile, `prefers-reduced-motion` respecté, SEO (schema.org HairSalon, Open Graph)

## Comment le salon reçoit les réservations
1. **Netlify Forms** : chaque demande apparaît dans *Netlify → Site → Forms → reservation*.
   Activer *Form notifications → Email* pour recevoir un e-mail à chaque demande.
2. **WhatsApp** : après l'envoi, la cliente clique « Confirmer sur WhatsApp » → message pré-rempli
   (prestations, date, nom, téléphone, référence) envoyé au +212 6 90 32 12 16.
3. **admin.html** : démonstration locale (données de l'appareil). Pour un tableau de bord partagé
   entre plusieurs appareils, brancher une base (Supabase / Google Sheets) — évolution possible.

## Déploiement
Glisser-déposer le dossier `elegance-coiffure/` sur https://app.netlify.com/drop
(ou relier le dépôt avec *publish directory* = `elegance-coiffure`). `netlify.toml` est inclus.

## À valider avec le salon avant la mise en ligne
- Prix et durées (`js/data.js`) — actuellement **indicatifs**
- Horaires d'ouverture (10h–22h, 7j/7 supposés) et jours de fermeture
- Code PIN de l'espace gérant (`admin.html`, constante `PIN`)
