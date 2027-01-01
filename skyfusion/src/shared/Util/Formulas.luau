-- Formules partagées : le serveur les utilise pour décider, le client uniquement pour afficher.
local Config = script.Parent.Parent.Config
local GameConfig = require(Config.GameConfig)
local Creatures = require(Config.Creatures)
local Variants = require(Config.Variants)
local Rarities = require(Config.Rarities)
local LuckyBlocks = require(Config.LuckyBlocks)

local Formulas = {}

function Formulas.creatureIncome(item)
	local def = Creatures.ById[item.id]
	local variant = Variants.ById[item.variant] or Variants.List[1]
	return def.income * variant.mult * (1 + GameConfig.LevelIncomeBonus * (item.level - 1))
end

function Formulas.creaturePower(item)
	local def = Creatures.ById[item.id]
	local variant = Variants.ById[item.variant] or Variants.List[1]
	return def.power * variant.mult * (1 + GameConfig.LevelPowerBonus * (item.level - 1))
end

function Formulas.levelCost(item)
	local def = Creatures.ById[item.id]
	local variant = Variants.ById[item.variant] or Variants.List[1]
	return math.floor(def.income * variant.mult * 12 * 1.22 ^ (item.level - 1))
end

function Formulas.sellValue(item)
	return math.floor(Formulas.creatureIncome(item) * Rarities.ById[Creatures.ById[item.id].rarity].sell)
end

-- Probabilités réelles d'un bloc avec un multiplicateur de chance (somme = 100).
-- Toutes les raretés au-dessus de la plus basse sont multipliées par la chance.
function Formulas.blockOdds(block, luck)
	luck = math.clamp(luck or 1, 1, LuckyBlocks.MaxLuck)
	local list, total, lowest = {}, 0, nil
	for index, rarity in ipairs(Rarities.List) do
		local base = block.odds[rarity.id]
		if base then
			lowest = lowest or index
			local weight = if index == lowest then base else base * luck
			total += weight
			table.insert(list, { rarity = rarity.id, chance = weight })
		end
	end
	for _, entry in ipairs(list) do
		entry.chance = entry.chance / total * 100
	end
	return list
end

function Formulas.variantOdds(luck)
	luck = math.clamp(luck or 1, 1, LuckyBlocks.MaxLuck)
	local list, rest = {}, 100
	for i = 2, #Variants.List do
		local variant = Variants.List[i]
		if variant.chance > 0 then
			local chance = variant.chance * luck
			rest -= chance
			table.insert(list, { variant = variant.id, chance = chance })
		end
	end
	table.insert(list, 1, { variant = "Normal", chance = rest })
	return list
end

return Formulas
