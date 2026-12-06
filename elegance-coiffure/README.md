# Elegance Coiffure — site public + espace gérant (réservations en direct)

Site premium pour **Elegance Coiffure (Chez Simo)**, coloriste & visagiste à Tanger. Réalisé par **WEBZIYA**.
HTML/CSS/JS pur, aucune étape de build. Les réservations sont stockées dans **Supabase** et arrivent
**en direct** dans l'espace gérant.

```
elegance-coiffure/
├── public/      → index zip publique : le site des clientes
├── admin/       → index zip admin    : l'espace gérant (réservations en temps réel + bouton « Ajouter »)
├── supabase/    → schema.sql + 02_connexion_email.sql : la base (déjà installée, fichiers de sauvegarde)
│                  functions/ec-forgot-password : envoi du lien « mot de passe oublié »
└── build.sh     → génère dist/index-zip-publique.zip et dist/index-zip-admin.zip
```

## 1. Mise en ligne (2 sites séparés)

Les deux dossiers se déploient **séparément** — l'adresse de l'admin n'apparaît nulle part sur le site public.

1. `./build.sh` → crée `dist/index-zip-publique.zip` et `dist/index-zip-admin.zip`
2. https://app.netlify.com/drop → déposer le **contenu** de `index-zip-publique.zip` (dézippé) → ex. `elegance-coiffure.netlify.app`
3. Refaire la même chose avec `index-zip-admin.zip` → ex. `elegance-gerant-xxxx.netlify.app` (nom discret conseillé)

Les deux zips fonctionnent aussi chez n'importe quel hébergeur statique (Hostinger, OVH, Vercel…).
L'admin envoie les en-têtes `noindex` + `X-Frame-Options: DENY` (fichier `admin/netlify.toml`).

## 2. Site public — réservation

Assistant en 4 étapes, avec un bandeau « 1. Choisissez → 2. Laissez votre numéro → 3. Le salon confirme » :

1. **Prestations** (prix et durée calculés en direct)
2. **Jour & heure d'arrivée** (créneaux de 30 min, jours passés / heures dépassées grisés)
3. **Votre numéro** — **obligatoire**, en premier, avec 🇲🇦, mise en forme automatique `06 12 34 56 78`,
   coche verte quand il est valide, message clair sinon (06 / 07 / 05 ou international `+…`).
   Prénom obligatoire, message facultatif.
4. **Vérification** — récapitulatif avec boutons « Modifier » pour chaque bloc, puis « Envoyer ma demande »

→ Écran de confirmation avec la référence (`EC-XXXXX`) et le numéro rappelé à la cliente.
→ Si la connexion échoue : écran « L'envoi n'a pas abouti » + bouton **Envoyer par WhatsApp** (message pré-rempli),
  aucune demande n'est perdue.

Le serveur re-vérifie tout (numéro, date, heure, prestations) et limite les abus
(5 demandes / heure / numéro, 60 demandes / 10 min au total).

**Télécharger l'application** (pied de page + menu mobile) : le site s'installe sur l'écran d'accueil
comme une vraie application (icône, plein écran, ouverture même hors connexion).
Android / Chrome : la fenêtre d'installation s'ouvre directement. iPhone : mode d'emploi en 3 gestes
(Partager → « Sur l'écran d'accueil » → Ajouter). Le bouton disparaît une fois l'application installée.

## 3. Espace gérant (admin)

L'adresse de l'admin peut être publique : **sans l'e-mail et le mot de passe, on ne voit rien**
(la liste des réservations n'est jamais envoyée sans session valide, vérifiée côté serveur).

- **Connexion par e-mail + mot de passe** — compte gérant : `simosimoelegance@gmail.com`
  (mot de passe communiqué séparément, stocké uniquement haché en bcrypt).
  Œil 👁 pour afficher le mot de passe, case « Rester connecté » (60 jours, sinon 12 h).
  8 essais faux en 15 min → verrouillage temporaire.
- **Mot de passe oublié ?** → l'e-mail du gérant reçoit un **lien 🔗** valable 1 heure (un seul usage)
  qui ouvre l'écran « Nouveau mot de passe » ; tous les autres appareils sont alors déconnectés.
  ⚠️ Deux réglages nécessaires (voir § 4 bis) : le secret Gmail, et **une première connexion**
  sur l'admin en ligne (l'adresse exacte de l'admin est mémorisée pour construire le lien).
- **Changer le mot de passe** : menu ⋯ → 🔑.
- **Réception en temps réel** : chaque nouvelle demande du site apparaît **toute seule**, avec
  son 🔔, une notification en haut à droite, la carte qui s'illumine, le compteur dans l'onglet `(1)`
  et — si autorisée via le bouton 🔔 — une **notification du téléphone / ordinateur**.
  Le voyant **« En direct »** (vert) indique la connexion temps réel ; en secours la liste se
  rafraîchit automatiquement toutes les 8 secondes (« Actualisation auto »).
- **Bouton « ＋ Ajouter »** (ou touche `N`, ou bouton rond doré sur mobile) : pour une réservation prise
  par téléphone ou au salon. **Seul le numéro est obligatoire**, le nom est facultatif ; prestations,
  date, heure, statut (Confirmée / À traiter) et note en option.
- **✓ Confirmer** → la réservation passe en « Confirmée » **et WhatsApp s'ouvre directement** sur le numéro
  de la cliente avec le message déjà écrit (FR ou AR selon la cliente) :
  « Votre demande de rendez-vous chez Elegance Coiffure est **acceptée** ✅ » + jour, heure, prestations,
  adresse et référence. Il reste seulement à appuyer sur **Envoyer**.
  **Annuler** propose « Prévenir sur WhatsApp » (créneau indisponible). Aussi : **Appeler**, supprimer.
- **Application** : menu ⋯ → « 📲 Installer l'app sur ce téléphone » (ou lien sous la connexion).
  Sur iPhone, les notifications ne marchent que depuis l'application installée.
- Chiffres clés : rendez-vous du jour, demandes à traiter, confirmées à venir, CA confirmé.
- Filtres (à traiter / confirmées / annulées, aujourd'hui / à venir / passées), recherche (numéro, prénom,
  prestation, référence), **export CSV** (Excel).

## 4. Base de données (Supabase)

Installée sur le projet Supabase existant (tables préfixées `ec_`), voir `supabase/schema.sql`
puis `supabase/02_connexion_email.sql` (connexion e-mail, sessions, liens de réinitialisation).

- La table `ec_reservations` **n'est pas lisible** avec la clé publique (RLS activé, accès révoqué).
- Le site public peut seulement **créer** une demande (`ec_create_reservation`).
- Toutes les fonctions admin vérifient un **jeton de session** (32 octets aléatoires, seul son SHA-256
  est stocké). Mot de passe en bcrypt, jamais conservé dans le navigateur.
- Le signal temps réel ne contient **aucune donnée personnelle** (juste « quelque chose a changé ») :
  l'admin recharge ensuite la liste avec sa session.
- La clé `sb_publishable_…` de `js/config.js` est publique par nature (prévue pour être dans le navigateur).

## 4 bis. Activer l'e-mail « Mot de passe oublié » (5 minutes, une seule fois)

L'e-mail part **depuis la boîte Gmail du salon** (`simosimoelegance@gmail.com`) vers elle-même.

1. Se connecter à ce Gmail → https://myaccount.google.com/security → activer la **Validation en deux étapes**.
2. https://myaccount.google.com/apppasswords → créer un mot de passe d'application « Elegance »
   → Google affiche 16 lettres (ex. `abcd efgh ijkl mnop`).
3. Supabase → projet → **Edge Functions → Secrets** → ajouter `GMAIL_APP_PASSWORD` = ces 16 lettres.
4. Ouvrir l'admin **en ligne** et se connecter une fois (mémorise l'adresse utilisée dans le lien).

Tant que ce n'est pas fait, l'écran « Mot de passe oublié » affiche : « L'envoi des e-mails n'est pas encore
activé… Contactez WEBZIYA. » (alternative : clé Resend `RESEND_API_KEY` + `EC_MAIL_FROM`).

## 5. Modifier le contenu

| Quoi | Où |
|---|---|
| Prestations, prix, durées, horaires, jours fermés, numéro WhatsApp | `public/js/data.js` (puis `./build.sh`, qui le recopie dans l'admin) |
| Textes FR / AR | `public/js/i18n.js` |
| Connexion Supabase | `public/js/config.js` (recopié dans l'admin par `build.sh`) |

## À valider avec le salon avant la mise en ligne

- Prix et durées (`js/data.js`) — actuellement **indicatifs**
- Horaires (10h–22h, 7j/7 supposés) et jours de fermeture éventuels
