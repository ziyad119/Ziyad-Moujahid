# Elegance Coiffure — site public + espace gérant (réservations en direct)

Site premium pour **Elegance Coiffure (Chez Simo)**, coloriste & visagiste à Tanger. Réalisé par **WEBZIYA**.
HTML/CSS/JS pur, aucune étape de build. Les réservations sont stockées dans **Supabase** et arrivent
**en direct** dans l'espace gérant.

```
elegance-coiffure/
├── public/      → index zip publique : le site des clientes
├── admin/       → index zip admin    : l'espace gérant (réservations en temps réel + bouton « Ajouter »)
├── supabase/    → schema.sql : la base de données (déjà installée, fichier de sauvegarde)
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

## 3. Espace gérant (admin)

- **Connexion par code d'accès** (communiqué séparément au gérant — il n'est écrit dans aucun fichier).
  Case « Rester connecté sur cet appareil ». 10 codes faux en 15 min → verrouillage temporaire.
- **Réception en temps réel** : chaque nouvelle demande du site apparaît **toute seule**, avec
  son 🔔, une notification en haut à droite, la carte qui s'illumine, le compteur dans l'onglet `(1)`
  et — si autorisée via le bouton 🔔 — une **notification du téléphone / ordinateur**.
  Le voyant **« En direct »** (vert) indique la connexion temps réel ; en secours la liste se
  rafraîchit automatiquement toutes les 8 secondes (« Actualisation auto »).
- **Bouton « ＋ Ajouter »** (ou touche `N`, ou bouton rond doré sur mobile) : pour une réservation prise
  par téléphone ou au salon. **Seul le numéro est obligatoire**, le nom est facultatif ; prestations,
  date, heure, statut (Confirmée / À traiter) et note en option.
- Par réservation : **WhatsApp** (message de confirmation pré-rempli en FR ou AR selon la cliente),
  **Appeler**, **Confirmer**, **Annuler**, supprimer.
- Chiffres clés : rendez-vous du jour, demandes à traiter, confirmées à venir, CA confirmé.
- Filtres (à traiter / confirmées / annulées, aujourd'hui / à venir / passées), recherche (numéro, prénom,
  prestation, référence), **export CSV** (Excel), **changement du code d'accès** (menu ⋯).

## 4. Base de données (Supabase)

Installée sur le projet Supabase existant (tables préfixées `ec_`), voir `supabase/schema.sql`.

- La table `ec_reservations` **n'est pas lisible** avec la clé publique (RLS activé, accès révoqué).
- Le site public peut seulement **créer** une demande (`ec_create_reservation`).
- Toutes les fonctions admin vérifient le code (stocké haché en bcrypt).
- Le signal temps réel ne contient **aucune donnée personnelle** (juste « quelque chose a changé ») :
  l'admin recharge ensuite la liste avec son code.
- La clé `sb_publishable_…` de `js/config.js` est publique par nature (prévue pour être dans le navigateur).

## 5. Modifier le contenu

| Quoi | Où |
|---|---|
| Prestations, prix, durées, horaires, jours fermés, numéro WhatsApp | `public/js/data.js` (puis `./build.sh`, qui le recopie dans l'admin) |
| Textes FR / AR | `public/js/i18n.js` |
| Connexion Supabase | `public/js/config.js` (recopié dans l'admin par `build.sh`) |

## À valider avec le salon avant la mise en ligne

- Prix et durées (`js/data.js`) — actuellement **indicatifs**
- Horaires (10h–22h, 7j/7 supposés) et jours de fermeture éventuels
