# SKYFUSION

Jeu Roblox original : simulator, tycoon, collection de créatures, fusion, Lucky Blocks et Rebirths sur une île flottante de cinq bases.

## Lancer le jeu

1. Ouvre `build/SKYFUSION.rbxl` dans Roblox Studio. La carte est déjà dedans.
2. Appuie sur **Play** (F5). Tu reçois une base et une créature.
3. Pour tester la sauvegarde : **File > Publish to Roblox**, puis **Game Settings > Security > Enable Studio Access to API Services**. Sans cela, tout marche dans Studio mais rien n'est sauvegardé.

## Avant de publier

- **Nombre de joueurs : 5 par serveur.** À régler dans les paramètres de l'expérience sur le Creator Dashboard. C'est obligatoire : il y a cinq bases.
- **Musique** : vide par défaut. Mets l'identifiant d'une musique dont tu as les droits dans `src/shared/Config/Sounds.luau`.
- **Lucky Blocks** : ils s'achètent uniquement avec l'argent du jeu et les chances sont affichées avant l'achat. Si tu ajoutes un jour des Robux, les règles de Roblox sur les objets aléatoires payants s'appliquent. Déclare aussi ces objets dans le questionnaire de contenu de l'expérience.

## Modifier le jeu

Tous les réglages sont dans `src/shared/Config/` :

| Fichier | Contenu |
| --- | --- |
| `GameConfig` | argent de départ, limites, sauvegarde |
| `Rarities`, `Variants` | revenus, couleurs, multiplicateurs, prix de revente |
| `Creatures` | les 112 créatures |
| `LuckyBlocks` | prix et chances des 8 blocs |
| `PowerShop` | améliorations, machines, équipements, objets permanents |
| `Rebirths` | prix, force demandée, places, récompenses |
| `Fusion`, `Decorations`, `Zones`, `Quests`, `Events` | fusion, thèmes, îles, missions, événements |

Les codes promo (`Codes`) et les recettes secrètes (`FusionRecipes`) sont dans `src/server/ServerConfig/`, que les joueurs ne peuvent pas lire.

Après une modification, avec [Rojo](https://rojo.space) et [Lune](https://github.com/lune-org/lune) :

```bash
rojo build -o build/SKYFUSION.rbxl && lune run tools/bake
```

Tu peux aussi modifier directement les scripts dans Studio.

## Où se trouve chaque système

| Dossier | Dans Studio | Rôle |
| --- | --- | --- |
| `src/server` | `ServerScriptService.SkyFusionServer` | 17 services : toutes les transactions, la sauvegarde, la sécurité |
| `src/shared` | `ReplicatedStorage.SkyFusion` | configuration, calculs, modèles 3D des créatures |
| `src/client` | `StarterGui.SkyFusionUI.Client` | interface et animations |

Le client n'envoie que des intentions (« ouvrir ce bloc ») par une seule `RemoteFunction`. Le serveur vérifie le type des données, la fréquence, le prix et les conditions, puis décide du résultat.

## Tests

Ils exécutent les vrais scripts hors de Studio avec des imitations des services Roblox :

```bash
lune run tests/server    # économie, sauvegarde, sécurité, récompenses
lune run tests/client    # clique dans chaque panneau, relié au vrai serveur
lune run tests/pacing    # rythme d'une partie jusqu'au Rebirth 12
```
