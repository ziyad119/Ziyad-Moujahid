# Prompt pour Claude Code — Atlas RP (carte d'identité RP + espace admin)

> Copie tout ce fichier dans Claude Code. Dézippe `client.zip` et `admin.zip` dans le même dossier
> `atlas-rp/`, pour avoir `atlas-rp/client/` et `atlas-rp/admin/`.

---

## Qui je suis et ce que je veux

Je suis le patron du serveur Roblox RP **Atlas RP** (jeu *Emergency Hamburg*), une communauté marocaine,
avec un serveur Discord du même nom. J'ai deux Cloudflare Workers qui partagent **une seule base D1**
(nom `atlas-rp`, liaison `DB`). Le code fonctionne et a déjà passé un audit de sécurité
(voir `RED-TEAM.md`). **Je veux que tu l'améliores encore, sans rien casser de ce qui existe.**

Réponds-moi en **français simple**. Je travaille surtout depuis mon téléphone.

## Les deux Workers

### 1. `client/worker.js` → Worker « worker-emergency-hamburg » (site public)

Parcours du joueur :

1. Il remplit : **nom d'utilisateur Roblox**, **nom d'utilisateur Discord**, **sa photo de profil Roblox** (obligatoire,
   redimensionnée à 420×420 en JPEG dans le navigateur), **langue**, **date de naissance**,
   et **une des deux cases** : « voice chat 13 – 18 ans » ou « voice chat 18 ans + ».
   - La case doit correspondre à l'âge calculé (13–17 → 13–18 ; 18+ → 18+). Moins de 13 ans → pas de voice chat (cases grisées).
2. Il doit cocher une **case bleue « J'ai lu toutes les politiques »** (bouton « Lire nos politiques » qui ouvre les règles).
   En échange il reçoit le rôle **« Bon citoyen »** sur sa carte.
3. Clic sur **Suivant** → un **bot** cherche son nom sur Roblox (`users.roblox.com/v1/usernames/users` puis
   `thumbnails.roblox.com/v1/users/avatar-headshot`) et récupère sa photo de profil officielle.
   Si le bot échoue, on garde la photo que le joueur a postée.
4. Une page dit : **« Vérifications terminées ! Attends 3 minutes et tu vas recevoir ta carte d'identité »**,
   avec un compte à rebours de **3 minutes** (fixé côté serveur dans `ready_at`).
   Le joueur reçoit un **lien secret** (`/?carte=<code de 48 caractères hexadécimaux>`) gardé aussi dans le `localStorage`.
5. Quand le temps est passé, la **carte d'identité** s'affiche (dessinée dans un `<canvas>` 1000×630) et se télécharge en PNG.

La carte ressemble à une vraie carte d'identité : fond de sécurité (guillochis, rosace, micro-texte),
puce dorée, hologramme, **photo fantôme**, signature, champs **français + arabe**,
statut « ★ BON CITOYEN · مواطن صالح », tampon « VÉRIFIÉE PAR LE STAFF » si le staff l'a validée,
bande MRZ en bas, et la mention « Document de jeu · sans valeur officielle ».
**Numéro de carte : 2 lettres + 6 chiffres** (ex. `MR044260`), **jamais répété** (contrainte `UNIQUE` + nouvel essai).

Autre fonction : bouton **« Devenir staff ou développeur »** → formulaire de candidature (poste, nom Roblox,
Discord, e-mail, âge, motivation, expérience) enregistré dans la table `applications`.

Routes : `GET /`, `POST /api/lookup`, `POST /api/register`, `GET /api/card?code=`, `POST /api/apply`.

### 2. `admin/worker.js` → Worker « worker-admin » (espace patron / équipe)

- **Connexion** par e-mail + mot de passe (PBKDF2-SHA256, 100 000 itérations, sel aléatoire).
  Session par cookie `atlas_admin` (HttpOnly, Secure, SameSite=Strict, 7 jours), **jeton stocké haché** (SHA-256) en base.
- **Compte patron** créé automatiquement au premier lancement : e-mail `ziyad2014aze@gmail.com`.
  Seule l'empreinte du mot de passe provisoire est dans le code (jamais le mot de passe en clair).
  À la première connexion, **changement de mot de passe obligatoire** (`must_change = 1`).
- **Rôles** : `patron`, `gérant`, `staff`, `modérateur`, `développeur`.
  - **Tout le monde** voit **toutes les cartes d'identité** (liste + détail + téléchargement).
  - Vérifier une carte : patron, gérant, staff, modérateur (pas développeur).
  - Supprimer une carte : patron et gérant.
  - Demandes staff/développeur : patron et gérant (accepter / refuser / supprimer).
  - **Gérer l'équipe** (ajouter avec e-mail + mot de passe, changer le rôle, changer le mot de passe, retirer) : **patron uniquement**.
    Un nouveau membre ou un mot de passe changé par le patron → `must_change = 1`.
- **Paramètres** : chacun change son propre mot de passe (les autres sessions sont alors fermées).
- **Mot de passe oublié** pour tout le monde : lien par e-mail valable 1 h (jeton haché en base),
  envoyé avec **Resend** si le secret `RESEND_API_KEY` existe (et `MAIL_FROM` pour l'expéditeur).
  Sans clé : message « demande au patron ».
- Tableau de bord : compteurs (cartes, dernières 24 h, demandes en attente, équipe), recherche,
  photos chargées à part via `GET /api/photo/:id` (la liste ne contient pas les images).

## Base de données (D1 partagée) — voir `schema.sql`

Tables : `cards`, `staff`, `sessions`, `resets`, `applications`, `hits` (anti-spam).
Les deux Workers créent les tables tout seuls (`CREATE TABLE IF NOT EXISTS` + `ALTER TABLE` silencieux pour les nouvelles colonnes).
**Toute nouvelle colonne doit être ajoutée de la même façon dans les deux Workers.**

## Règles à respecter

1. Ne jamais casser : le parcours joueur, l'attente de 3 min, le format du numéro, les droits par rôle, le changement de mot de passe obligatoire.
2. Ne jamais écrire de mot de passe en clair dans le code ni dans les logs.
3. Garder chaque Worker **déployable en collant un seul fichier** dans le tableau de bord Cloudflare (je n'ai pas toujours d'ordinateur).
   Tu peux créer un vrai projet (`src/`, build avec esbuild, tests), mais le résultat final doit rester **un fichier `worker.js` par Worker**.
4. Le code de dessin de la carte (`drawCard`) est **copié dans les deux Workers** : si tu le changes, change-le dans les deux
   (ou mieux : un fichier partagé `shared/card.js` injecté au build).
5. Tout le texte visible reste en **français** (avec l'arabe sur la carte).
6. Lance les tests (`admin/tests/securite.test.mjs`, avec Node 22 et `node:sqlite`) avant et après tes changements, et ajoute des tests pour chaque nouvelle fonction.

## Ce que je veux que tu améliores (par ordre de priorité)

1. **Vraie vérification Roblox** : le site donne un code (ex. `ATLAS-4F7K`) que le joueur met dans sa **description Roblox** ;
   le bot lit `users.roblox.com/v1/users/{id}` et vérifie le code → la carte passe en « vérifiée » automatiquement.
   Aujourd'hui, n'importe qui peut prendre le nom Roblox de quelqu'un d'autre (il ne peut juste pas écraser une carte existante).
2. **Bot Discord** : lier le compte Discord (OAuth2), **donner automatiquement le rôle « Bon citoyen »** sur le serveur Atlas RP
   et **envoyer la carte en message privé** quand les 3 minutes sont passées. Messages de bienvenue et de départ avec l'icône du serveur.
3. **Cloudflare Turnstile** sur l'inscription, la candidature et la connexion admin (anti-robots).
4. **Photos dans R2** au lieu de D1 (D1 garde seulement le chemin), avec une miniature.
5. **Journal d'activité** de l'équipe (qui a vérifié, supprimé, ajouté qui, quand), visible par le patron.
6. **Page publique de vérification** `/verifier/<numéro>` + **QR code** au dos de la carte, qui affiche seulement « carte valide / invalide »
   (aucune donnée personnelle).
7. **Verso de la carte** (2ᵉ face) et export PDF.
8. Langues de l'interface : français, arabe, darija.
9. Export CSV des cartes pour le patron, et suppression automatique des cartes demandée par un joueur.
10. Tout ce qui te paraît utile pour la sécurité, la vitesse et le design (mobile d'abord).

À la fin, donne-moi : les deux `worker.js` finaux, la liste de ce qui a changé, et les étapes pour les mettre en ligne,
expliquées très simplement.
