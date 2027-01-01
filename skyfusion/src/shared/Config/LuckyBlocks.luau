-- Les huit Lucky Blocks. `odds` = pourcentages exacts sans bonus de chance (total 100).
-- Achat uniquement avec les SkyCoins gagnés en jeu.
local LuckyBlocks = {}

LuckyBlocks.List = {
	{ id = "Common", name = "Common Lucky Block", price = 250, rebirth = 0, odds = { Common = 89, Rare = 10, Epic = 1 } },
	{ id = "Rare", name = "Rare Lucky Block", price = 5_000, rebirth = 0, odds = { Common = 35, Rare = 55, Epic = 9.5, Legendary = 0.5 } },
	{ id = "Epic", name = "Epic Lucky Block", price = 75_000, rebirth = 0, odds = { Rare = 38, Epic = 52, Legendary = 9.5, Mythic = 0.5 } },
	{ id = "Legendary", name = "Legendary Lucky Block", price = 1_500_000, rebirth = 1, odds = { Epic = 40, Legendary = 52, Mythic = 7.8, Divine = 0.2 } },
	{ id = "Mythic", name = "Mythic Lucky Block", price = 25_000_000, rebirth = 2, odds = { Legendary = 45, Mythic = 49, Divine = 5.9, Secret = 0.1 } },
	{ id = "Divine", name = "Divine Lucky Block", price = 400_000_000, rebirth = 3, odds = { Mythic = 50, Divine = 46.5, Secret = 3.48, OG = 0.02 } },
	{ id = "Secret", name = "Secret Lucky Block", price = 7_500_000_000, rebirth = 4, odds = { Divine = 60, Secret = 39.5, OG = 0.5 } },
	{ id = "OG", name = "OG Lucky Block", price = 150_000_000_000, rebirth = 6, odds = { Divine = 30, Secret = 65, OG = 5 } },
}

LuckyBlocks.ById = {}
for i, block in ipairs(LuckyBlocks.List) do
	block.order = i
	LuckyBlocks.ById[block.id] = block
	local total = 0
	for _, chance in pairs(block.odds) do
		total += chance
	end
	assert(math.abs(total - 100) < 1e-6, "Probabilités invalides pour " .. block.id)
end

LuckyBlocks.MaxOpen = 3 -- ouvertures en une fois
LuckyBlocks.MaxLuck = 3

return LuckyBlocks
