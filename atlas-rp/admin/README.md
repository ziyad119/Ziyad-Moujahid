# 🛡️ Atlas RP · Admin (espace patron, staff et développeurs)

Worker Cloudflare : **worker-admin**

## Ce que fait l'espace admin

- **Connexion** avec e-mail + mot de passe, et **mot de passe oublié** (lien par e-mail).
- **Ton compte patron** (`ziyad2014aze@gmail.com`) se crée tout seul au premier lancement, avec le mot de passe que tu as choisi.
  👉 À la **première connexion**, le site t'oblige à **changer ton mot de passe** (l'ancien a été écrit dans une conversation).
- **Toutes les cartes d'identité** : recherche, carte complète, photo postée par le joueur, téléchargement.
  Le patron, le gérant, le staff, les modérateurs **et les développeurs** voient toutes les cartes.
- **✔ Vérifier une carte** (tampon « vérifiée par le staff » sur la carte) : patron, gérant, staff, modérateur.
- **🗑️ Supprimer une carte** : patron et gérant.
- **📝 Demandes** pour devenir staff ou développeur : accepter ou refuser (patron et gérant).
- **⚙️ Paramètres** : chacun change son mot de passe. **Toi seul** ajoutes un membre (nom, Gmail, mot de passe, rôle), changes son rôle ou son mot de passe, ou le retires. Chaque nouveau membre doit changer son mot de passe à sa première connexion.
- **Compteurs** : cartes, nouvelles cartes (24 h), demandes en attente, équipe, **comptes Roblox prouvés**, **Discord liés**.

### Nouveautés

- **🔐 Compte Roblox prouvé** : la liste montre quelles cartes ont prouvé leur compte Roblox (code `ATLAS-XXXX` dans la description). Bouton **« Relire la description Roblox »** dans une carte pour revérifier.
- **Recto + verso** de la carte, avec **QR code** vers la page publique de vérification, et export **PDF**.
- **📜 Journal** (patron seulement) : qui s'est connecté, qui a vérifié / supprimé une carte, accepté une demande, changé un mot de passe… (gardé 1 an).
- **📥 Export CSV** (patron seulement) : toutes les cartes dans un fichier qui s'ouvre avec Excel ou Google Sheets.
- **🗑️ Supprimer une carte** efface aussi ses photos dans R2 et retire le rôle Discord.
- **Photos dans R2** + petites miniatures dans la liste (plus rapide sur téléphone). Bouton pour déplacer les anciennes photos.
- **Turnstile** (anti-robots) sur la connexion et sur « mot de passe oublié ».

Aperçus dans le dossier `apercu/`.

## Mettre en ligne (depuis le téléphone)

1. La base D1 `atlas-rp` doit déjà exister (créée avec le client).
2. **Workers et Pages → Créer → Worker** → nom `worker-admin` → **Déployer**.
3. **Modifier le code** → efface tout → colle tout le fichier `worker.js` → **Déployer**.
4. **Paramètres → Liaisons → Ajouter → Base de données D1** → nom de variable `DB` → **la même base** `atlas-rp`.
5. Ouvre l'adresse du Worker → connecte-toi → choisis ton nouveau mot de passe.


### Avec Cloudflare Pages + GitHub (la méthode utilisée pour Atlas RP)

1. **Workers et Pages → Create → Pages → Connect to Git** → dépôt **Ziyad-Moujahid**.
2. Project name `atlas-rp-admin` · Production branch `claude/atlas-rp-identity-card-csknsw` · Framework preset **None**.
3. Build command : `mkdir -p dist && cp worker.js dist/_worker.js` · Build output directory : `dist` · Root directory : `atlas-rp/admin`.
4. **Settings → Bindings → Add → D1 database** : `DB` → `atlas-rp`.
5. **Settings → Variables and Secrets** : `PUBLIC_URL` = `https://atlas-rp.pages.dev`.
6. Chaque modification envoyée sur GitHub remet le site en ligne tout seul.

### Options (les mêmes que pour le client, voir `client/README.md`)

- **Bucket R2** : liaison `PHOTOS` → le **même** bucket que le client.
- **Turnstile** : variable `TURNSTILE_SITE_KEY` + secret `TURNSTILE_SECRET`.
- **Adresse du site public** (pour le QR code) : variable `PUBLIC_URL`.
- **Discord** (pour retirer le rôle quand une carte est supprimée) : secret `DISCORD_BOT_TOKEN`, variables `DISCORD_GUILD_ID` et `DISCORD_ROLE_ID`.

L'onglet **Paramètres** de l'admin montre ce qui est allumé (R2, Turnstile, Discord, e-mail).

### Activer « mot de passe oublié » par e-mail (facultatif)

1. Crée un compte gratuit sur **resend.com** et copie ta clé API.
2. Dans `worker-admin` → **Paramètres → Variables et secrets** → ajoute le **secret** `RESEND_API_KEY`.
3. Pour écrire à toute l'équipe, vérifie un nom de domaine sur Resend et ajoute la variable `MAIL_FROM` (ex. `Atlas RP <noreply@ton-domaine.com>`).

Sans ça, c'est toi qui changes le mot de passe d'un membre dans Paramètres.

## Tests (avec un ordinateur)

Depuis le dossier `atlas-rp/` (Node 22 ou plus) :

```
npm install
npm test                         # fabrique les worker.js + 25 tests de sécurité + 86 tests des nouveautés
node admin/tests/serveur-local.mjs   # les deux sites en local : ports 8701 et 8702
```

Le vrai code est dans `src/` et `../shared/`. `worker.js` est **fabriqué** par `npm run build` : ne le modifie pas à la main.

## Les autres fichiers

- `../PROMPT-CLAUDE-CODE.md` : la demande d'amélioration.
- `../RED-TEAM.md` : l'audit de sécurité (10 failles corrigées, risques restants).
- `schema.sql` : la structure de la base.
