# 🪪 Atlas RP · Client (site public de la carte d'identité)

Worker Cloudflare : **worker-emergency-hamburg**

## Ce que fait le site

1. Le joueur écrit son **nom Roblox** et son **nom Discord**, poste sa **photo de profil Roblox**, choisit sa **langue** et sa **date de naissance**, puis coche **une des deux cases voice chat** (13 – 18 ans ou 18 ans +). Le site vérifie que la case va avec son âge.
2. Il coche la **case bleue « J'ai lu toutes les politiques »** → il reçoit le rôle **Bon citoyen**.
3. Il clique sur **Suivant** : un **bot** cherche son profil sur Roblox et récupère sa photo officielle. S'il ne la trouve pas, on garde la photo postée.
4. Une page dit : **« Attends 3 minutes et tu vas recevoir ta carte d'identité »**, avec un compte à rebours et un lien pour revenir.
5. La **carte d'identité** arrive, style vraie carte (puce, hologramme, français + arabe), avec un **numéro unique** de 2 lettres + 6 chiffres. Elle se télécharge en image.
6. Bouton **« Devenir staff ou développeur »** pour envoyer une candidature.

Aperçus dans le dossier `apercu/`.

## Mettre en ligne (depuis le téléphone, sans rien installer)

1. Cloudflare → **Stockage et bases de données → D1** → **Créer** → nom `atlas-rp`. (Une seule fois, pour les deux Workers.)
2. **Workers et Pages → Créer → Worker** → nom `worker-emergency-hamburg` → **Déployer**.
3. **Modifier le code** → efface tout → colle tout le fichier `worker.js` → **Déployer**.
4. **Paramètres → Liaisons → Ajouter → Base de données D1** → nom de variable `DB` → base `atlas-rp` → **Enregistrer**.
5. Ouvre l'adresse du Worker : le site marche. Les tables se créent toutes seules.

## Avec un ordinateur (option)

```
npx wrangler d1 create atlas-rp        # copie l'id dans wrangler.toml
npx wrangler deploy
```

## Les autres fichiers

- `PROMPT-CLAUDE-CODE.md` : à envoyer à Claude Code pour améliorer le projet.
- `RED-TEAM.md` : l'audit de sécurité (failles trouvées et corrigées).
- `schema.sql` : la structure de la base (pas obligatoire).
