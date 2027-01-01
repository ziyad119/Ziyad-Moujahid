-- Les huit raretés. `income` = revenu de départ par seconde, `power` = force de départ,
-- `sell` et `market` = prix de vente et prix au marché, en secondes de revenu.
-- `sell` doit rester assez bas pour qu'ouvrir puis revendre des Lucky Blocks ne soit jamais rentable (vérifié par les tests).
local Rarities = {}

Rarities.List = {
	{ id = "Common", name = "Commun", income = 10, power = 5, sell = 1, market = 30, color = Color3.fromRGB(150, 166, 186), dark = Color3.fromRGB(92, 106, 128) },
	{ id = "Rare", name = "Rare", income = 150, power = 60, sell = 1, market = 40, color = Color3.fromRGB(48, 156, 255), dark = Color3.fromRGB(18, 88, 190) },
	{ id = "Epic", name = "Épique", income = 1_000, power = 400, sell = 1, market = 60, color = Color3.fromRGB(171, 92, 255), dark = Color3.fromRGB(98, 38, 190) },
	{ id = "Legendary", name = "Légendaire", income = 15_000, power = 3_000, sell = 2, market = 100, color = Color3.fromRGB(255, 176, 32), dark = Color3.fromRGB(196, 104, 0) },
	{ id = "Mythic", name = "Mythique", income = 100_000, power = 25_000, sell = 6, market = 300, color = Color3.fromRGB(255, 72, 104), dark = Color3.fromRGB(178, 18, 62) },
	{ id = "Divine", name = "Divin", income = 750_000, power = 200_000, sell = 20, market = 600, color = Color3.fromRGB(255, 226, 120), dark = Color3.fromRGB(202, 140, 24) },
	{ id = "Secret", name = "Secret", income = 5_000_000, power = 1_500_000, sell = 40, market = 1200, color = Color3.fromRGB(64, 54, 110), dark = Color3.fromRGB(22, 16, 48) },
	{ id = "OG", name = "OG", income = 50_000_000, power = 15_000_000, sell = 60, market = 2400, color = Color3.fromRGB(38, 226, 190), dark = Color3.fromRGB(0, 122, 128) },
}

Rarities.ById = {}
Rarities.Index = {}
for i, rarity in ipairs(Rarities.List) do
	rarity.order = i
	Rarities.ById[rarity.id] = rarity
	Rarities.Index[rarity.id] = i
end

return Rarities
