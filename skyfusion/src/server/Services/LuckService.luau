-- LuckService : tirages aléatoires, uniquement côté serveur, avec les probabilités affichées au joueur.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage:WaitForChild("SkyFusion")
local Creatures = require(Shared.Config.Creatures)
local Formulas = require(Shared.Util.Formulas)

local LuckService = {}
local rng = Random.new()

-- Choisit une entrée { chance = ... } dans une liste dont le total vaut 100.
function LuckService.pick(entries)
	local total = 0
	for _, entry in ipairs(entries) do
		total += entry.chance
	end
	local roll = rng:NextNumber() * total
	for _, entry in ipairs(entries) do
		roll -= entry.chance
		if roll < 0 then
			return entry
		end
	end
	return entries[#entries]
end

function LuckService.chance(percent)
	return rng:NextNumber() * 100 < percent
end

function LuckService.creatureOf(rarityId)
	local pool = Creatures.ByRarity[rarityId]
	return pool[rng:NextInteger(1, #pool)].id
end

-- Contenu d'un Lucky Block : rareté, créature, variante.
function LuckService.rollBlock(block, luck)
	local rarity = LuckService.pick(Formulas.blockOdds(block, luck)).rarity
	local variant = LuckService.pick(Formulas.variantOdds(luck)).variant
	return { id = LuckService.creatureOf(rarity), variant = variant, rarity = rarity }
end

return LuckService
