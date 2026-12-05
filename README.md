# Ziyad Moujahid — Studio digital

Site vitrine statique (HTML/CSS/JS, sans dépendance ni build).

## Structure
- `index.html` — page unique : accueil, services, méthode, estimateur, FAQ, contact
- `assets/style.css` — styles (responsive, accessibilité, `prefers-reduced-motion`)
- `assets/main.js` — menu mobile, animations, estimateur, formulaire
- `netlify.toml` — configuration Netlify (en-têtes de sécurité)

## À personnaliser
- **Plausible** : `data-domain` dans `index.html` = domaine déclaré dans Plausible.
- **Formulaire de contact** : les messages arrivent dans Supabase › Table Editor › `zm_contact_messages` (écriture seule pour le public, anti-spam 3 messages / 10 min).

## Voir en local
Ouvrir `index.html` dans un navigateur.

## Comptes & abonnements

| Brique | Rôle |
|---|---|
| `compte.html` + `assets/account.js` | Connexion, inscription (code de vérification), mot de passe oublié (code), tableau de bord |
| `assets/config.js` | URL Supabase, clé publiable, liens de paiement Stripe, plans |
| Supabase `zm_profiles` | Plan, statut, client Stripe (le client ne peut modifier que son nom — RLS) |
| Supabase `zm_requests` + trigger | Demandes de modification, **limite mensuelle appliquée côté base** (1 / 5 / illimité) |
| Edge Function `zm-stripe-webhook` | Reçoit Stripe, vérifie la signature HMAC, active / met à jour / résilie le plan |

### Mise en service (une seule fois)
1. **Codes par email** — Supabase › Authentication › Email Templates :
   - *Confirm signup* : ajouter `Votre code : {{ .Token }}`
   - *Reset password* : ajouter `Votre code : {{ .Token }}`
2. **Envoi d'emails réel** — Supabase › Authentication › SMTP : brancher Resend (`smtp.resend.com`, port 465, utilisateur `resend`, mot de passe = clé API Resend) avec un domaine vérifié.
3. **Stripe** — créer 3 abonnements mensuels (5 €, 10 €, 20 €) et un *Payment Link* pour chacun, avec la métadonnée `plan` = `essentiel` / `pro` / `premium`. Coller les liens dans `assets/config.js`.
4. **Webhook Stripe** — endpoint `https://ebbmsxrewrceqrvrewkd.supabase.co/functions/v1/zm-stripe-webhook`, événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`. Enregistrer son secret `whsec_…` dans Supabase › Edge Functions › Secrets sous le nom `STRIPE_WEBHOOK_SECRET`.
5. **Portail client Stripe** (gérer / résilier) — l'activer dans Stripe et coller son lien dans `billingPortal`.
