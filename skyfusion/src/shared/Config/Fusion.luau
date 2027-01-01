-- Règles publiques du laboratoire. Les recettes secrètes restent côté serveur (ServerConfig/FusionRecipes).
return {
	MinCreatures = 2,
	MaxCreatures = 4,
	-- Chance de passer à la rareté supérieure selon le nombre de créatures utilisées.
	UpgradeChance = { [2] = 20, [3] = 45, [4] = 75 },
	-- Chance de monter d'un cran de variante.
	VariantChance = { [2] = 8, [3] = 15, [4] = 25 },
	MaxUpgradeChance = 90,
	CostSeconds = 90, -- coût = revenu total des créatures x secondes
	CooldownBase = 15,
	CooldownPerRarity = 8,
}
