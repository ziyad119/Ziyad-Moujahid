-- Progression d'une condition de déblocage : renvoie valeur actuelle, objectif.
local Creatures = require(script.Parent.Parent.Config.Creatures)

local Unlocks = {}

function Unlocks.progress(unlock, rebirths, stats, index)
	if not unlock then
		return 1, 1
	elseif unlock.kind == "rebirth" then
		return rebirths, unlock.goal
	elseif unlock.kind == "stat" then
		return stats[unlock.stat] or 0, unlock.goal
	elseif unlock.kind == "creature" then
		return if index[unlock.creature] then 1 else 0, 1
	elseif unlock.kind == "rarity" then
		for id in pairs(index) do
			local def = Creatures.ById[id]
			if def and def.rarity == unlock.rarity then
				return 1, 1
			end
		end
	end
	return 0, 1
end

return Unlocks
