--[[
	Les 1 000 000 de codes promo à rareté. Ici : combien il y en a, et ce qu'ils donnent.
	Les codes eux-mêmes sont calculés par le serveur avec une clé secrète (voir CodeService) : ils ne sont écrits nulle part.
	`uses` (facultatif) = nombre de joueurs qui peuvent utiliser le même code.
]]
local PromoCodes = {}

PromoCodes.List = {
	{ id = "Common", count = 500_000, reward = { { type = "income", seconds = 60, min = 1_000 } } },
	{ id = "Rare", count = 250_000, reward = { { type = "income", seconds = 120, min = 3_000 }, { type = "block", id = "Rare", amount = 1 } } },
	{ id = "Epic", count = 140_000, reward = { { type = "block", id = "Epic", amount = 1 }, { type = "boost", kind = "income", mult = 2, seconds = 300 } } },
	{ id = "Legendary", count = 70_000, uses = 500, reward = { { type = "block", id = "Legendary", amount = 1 }, { type = "boost", kind = "income", mult = 2, seconds = 600 } } },
	{ id = "Mythic", count = 30_000, uses = 100, reward = { { type = "block", id = "Mythic", amount = 1 }, { type = "boost", kind = "luck", mult = 1.5, seconds = 600 } } },
	{ id = "Divine", count = 8_000, uses = 25, reward = { { type = "block", id = "Divine", amount = 1 }, { type = "boost", kind = "luck", mult = 2, seconds = 600 } } },
	{ id = "Secret", count = 1_900, uses = 5, reward = { { type = "block", id = "Secret", amount = 1 }, { type = "boost", kind = "luck", mult = 2, seconds = 900 } } },
	{ id = "OG", count = 100, uses = 1, reward = { { type = "block", id = "OG", amount = 1 }, { type = "boost", kind = "income", mult = 3, seconds = 1_800 } } },
}
PromoCodes.PerDay = 10 -- codes à rareté utilisables par jour et par joueur

PromoCodes.ById = {}
PromoCodes.Total = 0
for _, entry in ipairs(PromoCodes.List) do
	entry.first = PromoCodes.Total -- numéro du premier code de cette rareté
	PromoCodes.Total += entry.count
	PromoCodes.ById[entry.id] = entry
end

function PromoCodes.rarityOf(number)
	for _, entry in ipairs(PromoCodes.List) do
		if number < entry.first + entry.count then
			return entry
		end
	end
	return nil
end

return PromoCodes
