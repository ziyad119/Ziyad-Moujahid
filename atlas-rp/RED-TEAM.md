# Audit de sécurité (red team) — Atlas RP

Date : 10/12/2026 · Portée : `worker-emergency-hamburg` (public) et `worker-admin` (équipe).
Toutes les failles ci-dessous ont été **corrigées et testées** (25 tests automatiques, tous ✅, plus un essai complet dans un navigateur).

## Failles trouvées et corrigées

| # | Gravité | Problème trouvé | Correction |
|---|---|---|---|
| 1 | 🔴 Haute | **Vol de carte** : en tapant le nom Roblox de quelqu'un d'autre, on pouvait remplacer sa carte (photo, Discord…). | Une carte existante n'est **jamais** remplacée (réponse 409). Seul le staff peut la supprimer pour la refaire. |
| 2 | 🔴 Haute | **Mot de passe du patron connu** (écrit dans une conversation). | Changement de mot de passe **obligatoire** à la première connexion : tout l'espace admin est bloqué avant. Pareil pour chaque nouveau membre. |
| 3 | 🔴 Haute | **Force brute** sur la connexion admin (essais illimités). | Blocage après **8 essais ratés en 15 minutes** par adresse IP, plus un délai sur chaque échec. |
| 4 | 🟠 Moyenne | Jetons de session et de « mot de passe oublié » stockés en clair dans la base. | Stockés **hachés** (SHA-256) : une fuite de la base ne permet pas de se connecter. |
| 5 | 🟠 Moyenne | **Spam** possible : inscriptions, candidatures, recherches Roblox illimitées. | Limites par IP : 6 cartes par heure, 3 candidatures par jour, 20 recherches par 10 minutes, 5 « mot de passe oublié » par heure. |
| 6 | 🟠 Moyenne | Requêtes envoyées depuis **un autre site** (CSRF). | Cookie `SameSite=Strict` et refus de toute requête dont l'origine est un autre site. |
| 7 | 🟠 Moyenne | Pas d'en-têtes de sécurité (injection de code, intégration dans un autre site). | **CSP** stricte, `X-Frame-Options: DENY`, `nosniff`, `no-referrer`, `Cache-Control: no-store`. |
| 8 | 🟡 Faible | Changer son mot de passe laissait les **autres sessions** ouvertes. | Les autres sessions sont fermées. Un nouveau mot de passe identique à l'ancien est refusé. |
| 9 | 🟡 Faible | La liste admin envoyait **toutes les photos** d'un coup (lent, lourd). | La liste est légère ; chaque photo est chargée à part, seulement pour l'équipe connectée. |
| 10 | 🟡 Faible | Le détail d'une carte renvoyait son **code secret** d'accès. | Le code secret n'est jamais renvoyé à l'admin. |

## Déjà bon dès le départ

- Mots de passe hachés avec PBKDF2-SHA256 (100 000 itérations) et un sel par compte. Comparaison en temps constant.
- Cookie HttpOnly + Secure. Impossible de créer un 2ᵉ patron. Seul le patron gère l'équipe.
- Les textes venant des joueurs sont toujours affichés comme du texte (pas de HTML), donc pas de XSS.
- Photos acceptées seulement en PNG, JPEG ou WebP (pas de SVG), avec une taille maximale.
- Les développeurs voient les cartes mais ne peuvent ni vérifier, ni supprimer, ni gérer l'équipe.

## Version 2 : ce qui a été ajouté

| # | Risque | Protection |
|---|---|---|
| 11 | Quelqu'un fait une carte avec le compte Roblox d'un autre. | Code `ATLAS-XXXX` à mettre dans la **description Roblox**, lu directement sur `users.roblox.com`. Tampon « COMPTE ROBLOX » seulement si le code y est. Le vrai propriétaire peut **récupérer** une carte prise par un autre. |
| 12 | Robots qui changent d'adresse IP. | **Cloudflare Turnstile** sur l'inscription, la candidature, la connexion admin et « mot de passe oublié » (vérifié côté serveur). |
| 13 | Faux lien Discord (CSRF OAuth). | `state` aléatoire, à usage unique, valable 10 min, lié à un cookie `SameSite=Lax`. Un Discord ne peut être lié qu'à **une seule** carte. |
| 14 | Messages Discord piégés (@everyone, liens). | `allowed_mentions` vide, textes des joueurs nettoyés. Le jeton du bot est un **secret**, jamais affiché ni écrit dans les logs. |
| 15 | Base trop lourde / photos lentes. | Photos dans **R2**, miniatures pour la liste admin, image limitée (PNG / JPEG / WebP, taille max), carte PNG vérifiée avant d'être gardée. |
| 16 | Page publique `/verifier` qui révèle des données. | Elle dit **seulement** « valide » ou « inconnue ». Aucun nom, âge ou photo. Limitée à 60 recherches / 10 min par IP. |
| 17 | Actions de l'équipe sans trace. | **Journal** (patron seulement) de chaque action sensible, gardé 1 an. Jamais de mot de passe dedans. |
| 18 | Export de données. | **CSV** réservé au patron, protégé contre l'injection de formules Excel, et noté dans le journal. |
| 19 | Données de mineurs gardées pour toujours. | Le joueur peut **supprimer sa carte** lui-même ; la suppression efface aussi les photos R2 et retire le rôle Discord. Ménage automatique des vieilles sessions, codes et liens. |
| 20 | Clickjacking / fuites. | En plus : `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`. La CSP n'autorise que Turnstile en plus du site. |

## Risques qui restent

1. **Mot de passe oublié par e-mail** : il faut un compte Resend et, pour écrire à tout le monde, un nom de domaine vérifié.
2. **Données de joueurs mineurs** : garder l'accès réservé à l'équipe, ne jamais rendre la base publique, ne pas partager l'export CSV.
3. **Bot Discord** : si son jeton fuit, le changer tout de suite (Developer Portal → Bot → Reset Token) et mettre le nouveau dans le secret.
4. **Roblox** peut changer ou limiter son API : la vérification par description s'arrêtera alors, mais le staff peut toujours vérifier à la main.
