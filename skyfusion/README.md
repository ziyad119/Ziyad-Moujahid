# SKYFUSION

Jeu Roblox original : simulator, tycoon, collection de créatures, fusion, Lucky Blocks et Rebirths sur une grande île ronde.

Cinq bases ouvertes sont alignées devant la place. L'argent va directement dans le compte. Autour, cinq niveaux où l'on va à pied : on s'entraîne pour être assez fort, puis on y bat les créatures sauvages, qu'on peut attraper. Chaque Rebirth agrandit la base.

## Lancer le jeu

1. Ouvre `build/SKYFUSION.rbxl` dans Roblox Studio. La carte est déjà dedans.
2. Appuie sur **Play** (F5). Tu reçois une base et une créature.
3. Pour tester la sauvegarde : **File > Publish to Roblox**, puis **Game Settings > Security > Enable Studio Access to API Services**. Sans cela, tout marche dans Studio mais rien n'est sauvegardé.

### Ou colle une seule ligne

Ouvre un jeu Baseplate, puis la barre de commande (Ctrl+9). Colle la ligne de `build/a-coller/UN_SEUL_SCRIPT.txt` et appuie sur Entrée : elle télécharge les 5 scripts d'ici et les range au bon endroit. Le dépôt doit être public à ce moment-là. Elle installe une version fixe : après une modification, pousse les fichiers, puis mets à jour l'adresse et les tailles dans `tools/installer.luau`.

### Ou colle les 5 scripts

Dans un jeu vide (modèle Baseplate), crée ces 5 scripts, efface ce qu'ils contiennent et colle le texte du fichier. La carte se construit toute seule en appuyant sur Play.

| Fichier de `build/a-coller/` | Où | Type | Nom |
| --- | --- | --- | --- |
| `1_SkyFusion.txt` | ReplicatedStorage | ModuleScript | **SkyFusion** (exactement) |
| `2_Serveur.txt` | ServerScriptService | Script | au choix |
| `3_Interface.txt` | StarterPlayer > StarterPlayerScripts | LocalScript | au choix |
| `4_Monde.txt` | ServerStorage | ModuleScript | **SkyFusionMonde** (exactement) |
| `5_Panneaux.txt` | ReplicatedStorage | ModuleScript | **SkyFusionPanneaux** (exactement) |

Ces fichiers sont fabriqués par `lune run tools/bundle`. N'utilise pas les deux versions dans le même jeu.

## Avant de publier

- **Nombre de joueurs : 5 par serveur.** À régler dans les paramètres de l'expérience sur le Creator Dashboard. C'est obligatoire : il y a cinq bases.
- **Musique** : vide par défaut. Mets l'identifiant d'une musique dont tu as les droits dans `src/shared/Config/Sounds.luau`.
- **Lucky Blocks** : ils s'achètent uniquement avec l'argent du jeu et les chances sont affichées avant l'achat. Si tu ajoutes un jour des Robux, les règles de Roblox sur les objets aléatoires payants s'appliquent. Déclare aussi ces objets dans le questionnaire de contenu de l'expérience.

## Panneau admin

Le propriétaire du jeu voit un bouton rouge **Admin** à l'écran (dans Studio, avant la publication, tu l'as aussi). Pour ajouter quelqu'un, écris son UserId dans `src/server/ServerConfig/Admins.luau`. Si le jeu appartient à un groupe, c'est le rang 255. Le serveur vérifie chaque commande.

- **Joueurs** : argent, Rebirths, blocs, bonus, aller voir, faire venir, geler, exclure, bannir.
- **Brainrots** : en donner à quelqu'un, ou en lâcher sur la place.
- **Admin Abuse** : argent x5, chance x3, lune, géants, boss, invasion, annonce… sur ce serveur ou sur tous.
- **Codes** : les 1 000 000 de codes, rangés par rareté.
- **Journal** : tout ce que les admins ont fait.

Les codes dépendent d'une clé secrète créée au premier lancement et gardée dans le DataStore du jeu. **Ne distribue que les codes lus dans le jeu publié** : ceux de Studio sans accès aux API changent à chaque essai.

## Modifier le jeu

Tous les réglages sont dans `src/shared/Config/` :

| Fichier | Contenu |
| --- | --- |
| `GameConfig` | argent de départ, limites, sauvegarde |
| `Rarities`, `Variants` | revenus, couleurs, multiplicateurs, prix de revente |
| `Creatures` | les 124 créatures, dont 11 brainrots |
| `LuckyBlocks` | prix et chances des 8 blocs |
| `PowerShop` | améliorations, machines, équipements, objets permanents |
| `Rebirths` | prix, force demandée, places, taille de la base, récompenses |
| `PromoCodes` | nombre et récompenses des 1 000 000 de codes, par rareté |
| `Boss`, `AdminEvents` | combat du Skyvoleur, événements « admin abuse » |
| `Fusion`, `Decorations`, `Zones`, `Quests`, `Events` | fusion, thèmes, niveaux et combats, missions, événements |

Les codes écrits à la main (`Codes`), les recettes secrètes (`FusionRecipes`) et la liste des admins (`Admins`) sont dans `src/server/ServerConfig/`, que les joueurs ne peuvent pas lire.

Après une modification, avec [Rojo](https://rojo.space) et [Lune](https://github.com/lune-org/lune) :

```bash
rojo build -o build/SKYFUSION.rbxl && lune run tools/bake
```

Tu peux aussi modifier directement les scripts dans Studio.

## Où se trouve chaque système

| Dossier | Dans Studio | Rôle |
| --- | --- | --- |
| `src/server` | `ServerScriptService.SkyFusionServer` | 21 services : toutes les transactions, la sauvegarde, la sécurité |
| `src/shared` | `ReplicatedStorage.SkyFusion` | configuration, calculs, modèles 3D des créatures |
| `src/client` | `StarterGui.SkyFusionUI.Client` | interface et animations |

Le client n'envoie que des intentions (« ouvrir ce bloc ») par une seule `RemoteFunction`. Le serveur vérifie le type des données, la fréquence, le prix et les conditions, puis décide du résultat.

## Tests

Ils exécutent les vrais scripts hors de Studio avec des imitations des services Roblox :

```bash
lune run tests/server    # économie, sauvegarde, sécurité, récompenses
lune run tests/client    # clique dans chaque panneau, relié au vrai serveur
lune run tests/bundle    # les 5 scripts à coller, dans un jeu vide
lune run tests/pacing    # rythme d'une partie jusqu'au Rebirth 12
```
