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
- Compteurs : cartes, nouvelles cartes des dernières 24 h, demandes en attente, taille de l'équipe.

Aperçus dans le dossier `apercu/`.

## Mettre en ligne (depuis le téléphone)

1. La base D1 `atlas-rp` doit déjà exister (créée avec le client).
2. **Workers et Pages → Créer → Worker** → nom `worker-admin` → **Déployer**.
3. **Modifier le code** → efface tout → colle tout le fichier `worker.js` → **Déployer**.
4. **Paramètres → Liaisons → Ajouter → Base de données D1** → nom de variable `DB` → **la même base** `atlas-rp`.
5. Ouvre l'adresse du Worker → connecte-toi → choisis ton nouveau mot de passe.

### Activer « mot de passe oublié » par e-mail (facultatif)

1. Crée un compte gratuit sur **resend.com** et copie ta clé API.
2. Dans `worker-admin` → **Paramètres → Variables et secrets** → ajoute le **secret** `RESEND_API_KEY`.
3. Pour écrire à toute l'équipe, vérifie un nom de domaine sur Resend et ajoute la variable `MAIL_FROM` (ex. `Atlas RP <noreply@ton-domaine.com>`).

Sans ça, c'est toi qui changes le mot de passe d'un membre dans Paramètres.

## Tests (avec un ordinateur)

Dézippe `client.zip` et `admin.zip` dans le même dossier, puis depuis `admin/` :

```
node tests/securite.test.mjs     # 25 tests de sécurité
node tests/serveur-local.mjs     # les deux sites en local : ports 8701 et 8702
```

Il faut Node 22 ou plus. Aucun paquet à installer.

## Les autres fichiers

- `PROMPT-CLAUDE-CODE.md` : à envoyer à Claude Code pour améliorer le projet.
- `RED-TEAM.md` : l'audit de sécurité (10 failles corrigées, risques restants).
- `schema.sql` : la structure de la base.
