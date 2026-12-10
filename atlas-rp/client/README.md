# 🪪 Atlas RP · Client (site public de la carte d'identité)

Worker Cloudflare : **worker-emergency-hamburg**

## Ce que fait le site

1. Le joueur choisit sa langue d'affichage : **Français**, **العربية** ou **Darija**.
2. Il **se connecte avec Discord** (bouton « Se connecter avec Discord ») : son nom Discord est pris directement sur son compte, il ne peut pas mettre le compte de quelqu'un d'autre. Un compte Discord = une seule carte.
   (Tant que l'application Discord n'est pas réglée, l'ancien champ « nom Discord » à taper reste affiché, pour que le site marche quand même.)
   Puis il écrit son **nom Roblox**, poste sa **photo de profil Roblox**, choisit sa **langue** et sa **date de naissance**, et coche **une des deux cases voice chat** (13 – 18 ans ou 18 ans +).
3. Il coche **« J'ai lu toutes les politiques »** → rôle **Bon citoyen**.
4. Il clique sur **Suivant** puis **Créer ma carte d'identité** : un **bot** cherche son profil Roblox et récupère sa photo officielle.
5. Une page dit : **« Attends 3 minutes et tu vas recevoir ta carte d'identité »** (l'attente est comptée par le serveur, on ne peut pas tricher).
   Pendant ce temps il peut :
   - **🔐 Prouver que le compte Roblox est à lui** : il colle un code `ATLAS-XXXX` dans sa description Roblox, le bot la lit → tampon **« COMPTE ROBLOX »** sur la carte.
   - **💬 Discord** : le bot lui donne le rôle **Bon citoyen** et lui envoie sa carte **en message privé** quand elle est prête (déjà lié s'il s'est connecté au début).
6. La **carte** arrive : **recto** + **verso** (statut, règles, **QR code**). Elle se télécharge en image (recto, verso) ou en **PDF** à imprimer (taille réelle d'une carte bancaire).
7. Le **QR code** ouvre la page publique `/verifier/<numéro>` : elle dit seulement **« carte valide »** ou **« carte inconnue »**, sans aucune info personnelle.
8. Bouton **« Supprimer ma carte »** : le joueur peut effacer sa carte lui-même (il doit retaper son numéro).
9. Bouton **« Devenir staff ou développeur »** pour envoyer une candidature.

Si quelqu'un a déjà pris ton nom Roblox, tu peux **récupérer la carte** en prouvant (avec le code dans la description Roblox) que le compte est à toi.

## Mettre en ligne (depuis le téléphone, sans rien installer)

### A. Le minimum (comme avant)

1. Cloudflare → **Stockage et bases de données → D1** → **Créer** → nom `atlas-rp`. (Une seule fois, pour les deux Workers.)
2. **Workers et Pages → Créer → Worker** → nom `worker-emergency-hamburg` → **Déployer**.
3. **Modifier le code** → efface tout → colle tout le fichier `worker.js` → **Déployer**.
4. **Paramètres → Liaisons → Ajouter → Base de données D1** → nom de variable `DB` → base `atlas-rp` → **Enregistrer**.
5. Ouvre l'adresse du Worker : le site marche. Les tables se créent et se mettent à jour toutes seules.

Tout le reste est **facultatif** : chaque option s'allume toute seule dès que ses réglages sont là.

### B. Les photos dans R2 (conseillé)

1. **R2** → **Créer un bucket** → nom `atlas-rp-photos`.
2. Dans le Worker → **Paramètres → Liaisons → Ajouter → Bucket R2** → nom de variable `PHOTOS` → bucket `atlas-rp-photos`.
3. Fais **pareil dans `worker-admin`** (même nom `PHOTOS`, même bucket).
4. Dans l'admin, onglet **Paramètres**, le bouton **« Déplacer les anciennes photos vers R2 »** range les anciennes photos.

### C. Anti-robots Turnstile (conseillé)

1. Cloudflare → **Turnstile** → **Ajouter un widget** → mets l'adresse de tes deux Workers → mode **Géré**.
2. Copie la **clé du site** et la **clé secrète**.
3. Dans **chaque** Worker → **Paramètres → Variables et secrets** :
   - variable `TURNSTILE_SITE_KEY` = la clé du site
   - **secret** `TURNSTILE_SECRET` = la clé secrète

### D. Adresse du site (pour le QR code)

Variable `PUBLIC_URL` = l'adresse du site public, par ex. `https://worker-emergency-hamburg.toncompte.workers.dev`.
Mets-la dans **les deux** Workers. (Sans elle, le site retient tout seul son adresse à la première visite.)

### E. Le bot Discord

1. Va sur **discord.com/developers/applications** → **New Application** → nom `Atlas RP`.
2. Onglet **Bot** → **Reset Token** → copie le jeton. Active **Server Members Intent**.
3. Onglet **OAuth2** → copie **Client ID** et **Client Secret** → dans **Redirects**, ajoute :
   `https://<adresse-du-site>/discord/callback`
4. Invite le bot sur ton serveur : OAuth2 → URL Generator → coche `bot` → permissions **Manage Roles**, **Send Messages**, **Create Instant Invite** → ouvre le lien.
5. Dans les réglages de ton serveur → **Rôles** : place le rôle du bot **au-dessus** de « Bon citoyen ».
6. Dans Discord, active le **mode développeur** (Paramètres → Avancés), puis clic droit → **Copier l'identifiant** sur : ton serveur, le rôle « Bon citoyen », le salon de bienvenue (et celui des départs si tu veux).
7. Dans `worker-emergency-hamburg` → **Paramètres → Variables et secrets** :
   - **secret** `DISCORD_BOT_TOKEN`, **secret** `DISCORD_CLIENT_SECRET`
   - variables `DISCORD_CLIENT_ID`, `DISCORD_GUILD_ID`, `DISCORD_ROLE_ID`, `DISCORD_WELCOME_CHANNEL_ID`, `DISCORD_LEAVE_CHANNEL_ID` (facultatif)
8. Dans `worker-admin`, ajoute aussi `DISCORD_BOT_TOKEN` (secret), `DISCORD_GUILD_ID` et `DISCORD_ROLE_ID` : quand une carte est supprimée, le rôle est retiré.
   Sur **Cloudflare Pages** : mêmes noms, dans le projet → **Settings → Variables and Secrets**, puis refais un déploiement.
   Adresse de retour à mettre dans Discord (Redirects) : `https://atlas-rp.pages.dev/discord/callback`.
9. **Paramètres → Déclencheurs → Déclencheurs Cron → Ajouter** → `* * * * *` (chaque minute).
   C'est lui qui envoie les cartes en message privé, les messages de bienvenue / départ, et fait le ménage.

⚠️ Les jetons et clés secrètes vont **toujours** dans « Secret », jamais dans le code.

## Avec un ordinateur (option)

```
npm install
npm test                         # fabrique les worker.js et lance tous les tests
npx wrangler d1 create atlas-rp  # copie l'id dans wrangler.toml
cd client && npx wrangler deploy
```

## Modifier le code

Le vrai code est dans `src/` et `../shared/`. `worker.js` est **fabriqué** par `npm run build` : ne le modifie pas à la main.

## Les autres fichiers

- `schema.sql` : la structure de la base (pas obligatoire, les Workers la créent seuls).
- `../RED-TEAM.md` : l'audit de sécurité.
